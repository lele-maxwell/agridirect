//! Which URL goes to which handler. Product routes will live under `/api/v1`.

use axum::{Router, routing::get};

use crate::{handlers, state::AppState};

pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/health", get(handlers::health::health))
        .route("/ready", get(handlers::health::ready))
        // Same checks through the public proxy (Caddy sends /api/* here unchanged).
        .route("/api/health", get(handlers::health::health))
        .route("/api/ready", get(handlers::health::ready))
        .with_state(state)
}
