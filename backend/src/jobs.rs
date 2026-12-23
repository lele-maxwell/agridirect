//! Background jobs. They run inside the API; a database lock keeps two copies from doing the same
//! job at once (see `repositories::expiry`).

use std::{sync::Arc, time::Duration};

use sqlx::PgPool;

use crate::{
    notchpay::NotchPay,
    repositories::{device_sessions, expiry},
    services::{bundles, file_cleanup},
    storage::Storage,
};

/// Hides live listings nobody confirmed: once when the API starts, then every hour.
pub fn start(db: PgPool) {
    tokio::spawn(async move {
        let mut tick = tokio::time::interval(Duration::from_secs(3600));
        loop {
            tick.tick().await; // the first tick is at once
            match expiry::expire_stale(&db).await {
                Ok(Some(n)) if n > 0 => tracing::info!(listings = n, "expired stale listings"),
                Ok(_) => {}
                Err(e) => tracing::warn!(error = %e, "expiry job failed"),
            }
            if let Err(e) = device_sessions::clean_up(&db).await {
                tracing::warn!(error = %e, "device session clean-up failed");
            }
        }
    });
}

/// The payment safety net: every 30 seconds, ask Notch Pay about purchases that are still waiting
/// after two minutes (a lost or late webhook), and expire the ones nobody paid after ten.
pub fn start_payments(db: PgPool, pay: Arc<NotchPay>) {
    tokio::spawn(async move {
        let mut tick = tokio::time::interval(Duration::from_secs(30));
        loop {
            tick.tick().await;
            bundles::check_waiting(&db, &pay).await;
        }
    });
}

/// Once a day, first a minute after the API starts: deletes stored files nothing uses.
pub fn start_file_cleanup(db: PgPool, store: Arc<Storage>) {
    tokio::spawn(async move {
        let first = tokio::time::Instant::now() + Duration::from_secs(60);
        let mut tick = tokio::time::interval_at(first, Duration::from_secs(86_400));
        loop {
            tick.tick().await;
            file_cleanup::run(&db, &store).await;
        }
    });
}

/// Every minute: deals with bundles that just ended.
pub fn start_bundle_ends(db: PgPool) {
    tokio::spawn(async move {
        let mut tick = tokio::time::interval(Duration::from_secs(60));
        loop {
            tick.tick().await;
            bundles::handle_ended(&db).await;
        }
    });
}
