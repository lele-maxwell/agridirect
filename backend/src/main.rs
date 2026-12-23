//! AgriDirect API: `/health`, `/ready`, the public read-only listing routes under `/api/v1`,
//! and the database migrations at start.

mod auth;
mod config;
mod cors;
mod error;
mod handlers;
mod jobs;
mod keycloak;
mod models;
mod notchpay;
mod repositories;
mod routes;
mod sealing;
mod seed;
mod services;
mod state;
mod storage;
mod tls;

use std::sync::Arc;

use sqlx::postgres::PgPoolOptions;
use tracing_subscriber::EnvFilter;

use crate::state::AppState;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into()))
        .init();

    let config = config::Config::from_env()?;

    let db = match &config.database_url {
        Some(url) => {
            let pool = PgPoolOptions::new()
                .max_connections(10)
                .connect(url)
                .await?;
            sqlx::migrate!("./migrations").run(&pool).await?;
            tracing::info!("database connected, migrations applied");
            if config.seed_demo_data {
                seed::load_demo_data(&pool).await?;
            }
            Some(pool)
        }
        None => {
            tracing::warn!("DATABASE_URL not set: starting without a database");
            None
        }
    };

    let payments = config
        .notchpay
        .clone()
        .and_then(|(public, private, hash)| notchpay::NotchPay::new(public, private, hash))
        .map(Arc::new);
    if payments.is_none() {
        tracing::warn!("NOTCHPAY_* keys not set: bundles cannot be bought");
    }

    if let Some(pool) = &db {
        jobs::start(pool.clone());
        jobs::start_bundle_ends(pool.clone());
        if let Some(pay) = &payments {
            jobs::start_payments(pool.clone(), pay.clone());
        }
    }

    let auth = config.keycloak_issuer_url.as_ref().map(|base| {
        let base = base.trim_end_matches('/');
        let issuer = config
            .keycloak_token_issuer
            .as_deref()
            .map_or_else(|| base.to_string(), |i| i.trim_end_matches('/').to_string());
        Arc::new(auth::Verifier::keycloak(
            issuer,
            format!("{base}/protocol/openid-connect/certs"),
            config.keycloak_client_id.clone(),
        ))
    });
    if auth.is_none() {
        tracing::warn!("KEYCLOAK_ISSUER_URL not set: signed-in routes answer 401");
    }

    let storage = config.s3.as_ref().map(|c| {
        Arc::new(storage::Storage::new(
            &c.endpoint,
            &c.public_url,
            &c.access_key,
            &c.secret_key,
        ))
    });
    if storage.is_none() {
        tracing::warn!("S3_* not set: listing photos are off");
    }
    if let (Some(pool), Some(store)) = (&db, &storage) {
        jobs::start_file_cleanup(pool.clone(), store.clone());
    }

    let device = match (&config.keycloak_issuer_url, config.device_key) {
        (Some(realm), Some(key)) => Some(Arc::new(services::device_sessions::Device {
            sealer: sealing::Sealer::new(&key),
            keycloak: keycloak::TokenClient::new(realm, &config.keycloak_client_id),
            secure_cookie: config.cookie_secure,
        })),
        _ => {
            tracing::warn!(
                "DEVICE_TOKEN_KEY or KEYCLOAK_ISSUER_URL not set: device sign-in is off"
            );
            None
        }
    };

    let listener = tokio::net::TcpListener::bind(config.addr).await?;
    tracing::info!(addr = %config.addr, version = config::VERSION, "agridirect-backend listening");

    axum::serve(
        listener,
        routes::router(
            AppState {
                db,
                auth,
                storage,
                device,
                payments,
            },
            cors::AllowedOrigins::parse(&config.cors_allow_origins),
        ),
    )
    .with_graceful_shutdown(shutdown_signal())
    .await?;
    Ok(())
}

/// Stops cleanly on Ctrl+C or when Docker sends SIGTERM.
async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };
    #[cfg(unix)]
    let terminate = async {
        if let Ok(mut s) = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        {
            s.recv().await;
        }
    };
    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();
    tokio::select! { _ = ctrl_c => {}, _ = terminate => {} }
}
