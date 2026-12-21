//! The market prices: a public table, and the admin's list and edits.

use axum::{
    Json,
    extract::{Path, State, rejection::JsonRejection},
    http::StatusCode,
};

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::prices::{Price, PriceInput},
    services::market_prices as service,
    state::AppState,
};

/// `GET /api/v1/prices`: the prices that are set.
pub async fn public(State(state): State<AppState>) -> Result<Json<Vec<Price>>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::public(db).await?))
}

/// `GET /api/v1/admin/prices`: every category, set or not.
pub async fn admin(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Vec<Price>>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::for_admin(db, &user).await?))
}

/// `PUT /api/v1/admin/prices/{slug}`
pub async fn save(
    State(state): State<AppState>,
    user: AuthUser,
    Path(slug): Path<String>,
    body: Result<Json<PriceInput>, JsonRejection>,
) -> Result<StatusCode, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::save(db, &user, &slug, input).await?;
    Ok(StatusCode::NO_CONTENT)
}
