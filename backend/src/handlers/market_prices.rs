//! The market prices: a public table, and the admin's list and edits.

use axum::{
    Json,
    extract::{State, rejection::JsonRejection},
    http::StatusCode,
};

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::prices::{NewProduct, Price, PriceBatch},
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

/// `PUT /api/v1/admin/prices`: publish the prices that changed.
pub async fn publish(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<PriceBatch>, JsonRejection>,
) -> Result<StatusCode, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::publish(db, &user, input).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// `POST /api/v1/admin/prices`: a new product with its first price.
pub async fn add_product(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<NewProduct>, JsonRejection>,
) -> Result<StatusCode, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::add_product(db, &user, input).await?;
    Ok(StatusCode::NO_CONTENT)
}
