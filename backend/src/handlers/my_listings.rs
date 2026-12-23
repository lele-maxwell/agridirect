//! A seller's own listings: list, create, change, and send for review. Approved sellers only.

use axum::{
    Json,
    extract::{Path, State, rejection::JsonRejection},
};

use serde::Deserialize;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::my_listing::{ListingInput, MyListing, Quota},
    services::{my_listings as service, photos},
    state::AppState,
    storage::UploadForm,
};

/// `GET /api/v1/me/listings`
pub async fn list(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Vec<MyListing>>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        service::list_mine(db, state.storage.as_deref(), &user).await?,
    ))
}

/// `GET /api/v1/me/quota`: free listing spaces and how many are used.
pub async fn quota(State(state): State<AppState>, user: AuthUser) -> Result<Json<Quota>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::quota(db, &user).await?))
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
    Ok(Json(
        service::create(db, state.storage.as_deref(), &user, input).await?,
    ))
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
    Ok(Json(
        service::update(db, state.storage.as_deref(), &user, &id, input).await?,
    ))
}

/// `POST /api/v1/me/listings/{id}/submit`: sends a draft to the admins.
pub async fn submit(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<Json<MyListing>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        service::submit(db, state.storage.as_deref(), &user, &id).await?,
    ))
}

#[derive(Deserialize)]
pub struct UploadRequest {
    content_type: String,
    /// A UUID the app makes up for this photo; the same one again means the same file.
    #[serde(default)]
    client_id: Option<String>,
    /// The form is for the photo's small copy.
    #[serde(default)]
    small: bool,
}

#[derive(Deserialize)]
pub struct AddPhoto {
    key: String,
}

/// `POST /api/v1/me/listings/{id}/photos/upload`: a signed form to send one photo to storage.
pub async fn photo_upload(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    body: Result<Json<UploadRequest>, JsonRejection>,
) -> Result<Json<UploadForm>, ApiError> {
    let Json(req) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    let form = photos::upload_form(
        db,
        state.storage.as_deref(),
        &user,
        &id,
        &req.content_type,
        req.client_id.as_deref(),
        req.small,
    )
    .await?;
    Ok(Json(form))
}

/// `POST /api/v1/me/listings/{id}/photos`: records a photo that was uploaded.
pub async fn photo_add(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    body: Result<Json<AddPhoto>, JsonRejection>,
) -> Result<Json<MyListing>, ApiError> {
    let Json(req) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        photos::add(db, state.storage.as_deref(), &user, &id, &req.key).await?,
    ))
}

/// `DELETE /api/v1/me/listings/{id}/photos/{photo_id}`
pub async fn photo_remove(
    State(state): State<AppState>,
    user: AuthUser,
    Path((id, photo_id)): Path<(String, String)>,
) -> Result<Json<MyListing>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        photos::remove(db, state.storage.as_deref(), &user, &id, &photo_id).await?,
    ))
}
