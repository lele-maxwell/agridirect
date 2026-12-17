//! A seller's own listings: list, create, change, and send for review. Approved sellers only.

use axum::{
    Json,
    extract::{Path, State, rejection::JsonRejection},
};

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::my_listing::{ListingInput, MyListing},
    services::my_listings as service,
    state::AppState,
};

/// `GET /api/v1/me/listings`
pub async fn list(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Vec<MyListing>>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::list_mine(db, &user).await?))
}

/// `POST /api/v1/me/listings`: creates a draft.
pub async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<ListingInput>, JsonRejection>,
) -> Result<Json<MyListing>, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let input = service::clean_listing(input)?; // wrong input never reaches the database
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::create(db, &user, input).await?))
}

/// `PUT /api/v1/me/listings/{id}`: changes a draft (or a rejected listing).
pub async fn update(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    body: Result<Json<ListingInput>, JsonRejection>,
) -> Result<Json<MyListing>, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let input = service::clean_listing(input)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::update(db, &user, &id, input).await?))
}

/// `POST /api/v1/me/listings/{id}/submit`: sends a draft to the admins.
pub async fn submit(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<Json<MyListing>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::submit(db, &user, &id).await?))
}
