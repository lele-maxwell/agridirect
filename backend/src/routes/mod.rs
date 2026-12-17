//! Which URL goes to which handler. Product routes live under `/api/v1`.

use axum::{
    Router, middleware,
    routing::{get, post},
};

use crate::{
    cors::{AllowedOrigins, allow_listed_origins},
    handlers,
    state::AppState,
};

pub fn router(state: AppState, origins: AllowedOrigins) -> Router {
    Router::new()
        .route("/health", get(handlers::health::health))
        .route("/ready", get(handlers::health::ready))
        // Same checks through the public proxy (Caddy sends /api/* here unchanged).
        .route("/api/health", get(handlers::health::health))
        .route("/api/ready", get(handlers::health::ready))
        // Signed in.
        .route("/api/v1/me", get(handlers::me::me))
        .route("/api/v1/me/registration", post(handlers::me::register))
        // Admins only: the review queue of new sellers.
        .route("/api/v1/admin/sellers", get(handlers::admin::sellers))
        .route(
            "/api/v1/admin/sellers/{id}/approve",
            post(handlers::admin::approve),
        )
        .route(
            "/api/v1/admin/sellers/{id}/reject",
            post(handlers::admin::reject),
        )
        // Public, read-only: what buyers see.
        .route("/api/v1/listings", get(handlers::listings::list))
        .route("/api/v1/listings/{id}", get(handlers::listings::listing))
        .route("/api/v1/sellers/{id}", get(handlers::listings::seller))
        .route(
            "/api/v1/sellers/{id}/listings",
            get(handlers::listings::seller_listings),
        )
        .layer(middleware::from_fn_with_state(
            origins,
            allow_listed_origins,
        ))
        .with_state(state)
}
