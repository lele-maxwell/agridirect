//! Which URL goes to which handler. Product routes live under `/api/v1`.

use axum::{Router, routing::get};

use crate::{handlers, state::AppState};

pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/health", get(handlers::health::health))
        .route("/ready", get(handlers::health::ready))
        // Same checks through the public proxy (Caddy sends /api/* here unchanged).
        .route("/api/health", get(handlers::health::health))
        .route("/api/ready", get(handlers::health::ready))
        // Public, read-only: what buyers see.
        .route("/api/v1/listings", get(handlers::listings::list))
        .route("/api/v1/listings/{id}", get(handlers::listings::listing))
        .route("/api/v1/sellers/{id}", get(handlers::listings::seller))
        .route(
            "/api/v1/sellers/{id}/listings",
            get(handlers::listings::seller_listings),
        )
        .with_state(state)
}
