//! The categories and regions: a public list, and the admin's changes.

use axum::{
    Json,
    extract::{Path, State, rejection::JsonRejection},
    http::StatusCode,
};

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::catalog::{ActiveInput, AdminCatalog, Catalog, NewCategory},
    services::catalog as service,
    state::AppState,
};

/// `GET /api/v1/catalog`: the categories and regions that are on.
pub async fn public(State(state): State<AppState>) -> Result<Json<Catalog>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::public(db).await?))
}

/// `GET /api/v1/admin/catalog`: everything, with how much each is used.
pub async fn admin(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<AdminCatalog>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::for_admin(db, &user).await?))
}

/// `POST /api/v1/admin/categories`
pub async fn add_category(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<NewCategory>, JsonRejection>,
) -> Result<StatusCode, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::add_category(db, &user, input).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// `PUT /api/v1/admin/categories/{slug}/active`
pub async fn set_category(
    State(state): State<AppState>,
    user: AuthUser,
    Path(slug): Path<String>,
    body: Result<Json<ActiveInput>, JsonRejection>,
) -> Result<StatusCode, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::set_category(db, &user, &slug, input.active).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// `PUT /api/v1/admin/regions/{slug}/active`
pub async fn set_region(
    State(state): State<AppState>,
    user: AuthUser,
    Path(slug): Path<String>,
    body: Result<Json<ActiveInput>, JsonRejection>,
) -> Result<StatusCode, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::set_region(db, &user, &slug, input.active).await?;
    Ok(StatusCode::NO_CONTENT)
}
