//! A seller's own listing: pause, resume, mark sold out, renew, delete.

use axum::{
    Json,
    extract::{Path, State, rejection::JsonRejection},
    http::StatusCode,
};
use serde::Deserialize;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::my_listing::MyListing,
    services::listing_actions::{self as service, Action},
    state::AppState,
};

#[derive(Deserialize)]
pub struct ActionRequest {
    action: Action,
}

/// `POST /api/v1/me/listings/{id}/action`
pub async fn act(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    body: Result<Json<ActionRequest>, JsonRejection>,
) -> Result<Json<MyListing>, ApiError> {
    let Json(req) = body.map_err(|_| ApiError::BadRequest("invalid_action"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        service::act(db, state.storage.as_deref(), &user, &id, req.action).await?,
    ))
}

/// `DELETE /api/v1/me/listings/{id}`
pub async fn delete(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::delete(db, &user, &id).await?;
    Ok(StatusCode::NO_CONTENT)
}
