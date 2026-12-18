//! Background jobs. They run inside the API; a database lock keeps two copies from doing the same
//! job at once (see `repositories::expiry`).

use std::time::Duration;

use sqlx::PgPool;

use crate::repositories::{device_sessions, expiry};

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
