//! A seller's Alerts.

use axum::{Json, extract::State, http::StatusCode};

use crate::{
    auth::AuthUser, error::ApiError, models::alert::Alerts, services::alerts as service,
    state::AppState,
};

/// `GET /api/v1/me/alerts`
pub async fn list(State(state): State<AppState>, user: AuthUser) -> Result<Json<Alerts>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::list(db, &user).await?))
}

/// `POST /api/v1/me/alerts/seen`
pub async fn seen(State(state): State<AppState>, user: AuthUser) -> Result<StatusCode, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::mark_seen(db, &user).await?;
    Ok(StatusCode::NO_CONTENT)
}
