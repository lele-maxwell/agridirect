//! The admin's platform rules.

use axum::{
    Json,
    extract::{State, rejection::JsonRejection},
};

use crate::{
    auth::AuthUser, error::ApiError, models::rules::RulesForm, services::rules as service,
    state::AppState,
};

/// `GET /api/v1/admin/rules`
pub async fn get(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<RulesForm>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::get(db, &user).await?))
}

/// `PUT /api/v1/admin/rules`
pub async fn save(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<RulesForm>, JsonRejection>,
) -> Result<Json<RulesForm>, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::save(db, &user, input).await?))
}
