//! The admin's updates for sellers.

use axum::{
    Json,
    extract::{Path, State, rejection::JsonRejection},
    http::StatusCode,
};

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::update::{TeamUpdate, UpdateInput},
    services::team_updates as service,
    state::AppState,
};

/// `GET /api/v1/admin/updates`
pub async fn list(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Vec<TeamUpdate>>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::list(db, &user).await?))
}

/// `POST /api/v1/admin/updates`
pub async fn post(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<UpdateInput>, JsonRejection>,
) -> Result<StatusCode, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::post(db, &user, input).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// `DELETE /api/v1/admin/updates/{id}`
pub async fn remove(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::remove(db, &user, &id).await?;
    Ok(StatusCode::NO_CONTENT)
}
