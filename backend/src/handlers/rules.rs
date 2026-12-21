//! The admin's platform rules.

use axum::{
    Json,
    extract::{State, rejection::JsonRejection},
};

use crate::{
    auth::AuthUser, error::ApiError, models::rules::Rules, services::rules as service,
    state::AppState,
};

/// `GET /api/v1/admin/rules`
pub async fn get(State(state): State<AppState>, user: AuthUser) -> Result<Json<Rules>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::get(db, &user).await?))
}

/// `PUT /api/v1/admin/rules`
pub async fn save(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<Rules>, JsonRejection>,
) -> Result<Json<Rules>, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::save(db, &user, input).await?))
}
