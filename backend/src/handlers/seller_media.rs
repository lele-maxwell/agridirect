//! A seller's profile photo and a cooperative's certificate, and the admin's way to read one.

use axum::{
    Json,
    extract::{Path, State, rejection::JsonRejection},
};
use serde::{Deserialize, Serialize};

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::profile::Me,
    services::seller_media::{self as service, Kind},
    state::AppState,
    storage::UploadForm,
};

#[derive(Deserialize)]
pub struct UploadRequest {
    content_type: String,
}

#[derive(Deserialize)]
pub struct RecordRequest {
    key: String,
}

#[derive(Serialize)]
pub struct Link {
    url: String,
}

async fn upload(
    state: AppState,
    user: AuthUser,
    kind: Kind,
    body: Result<Json<UploadRequest>, JsonRejection>,
) -> Result<Json<UploadForm>, ApiError> {
    let Json(req) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        service::upload_form(db, state.storage.as_deref(), &user, kind, &req.content_type).await?,
    ))
}

async fn record(
    state: AppState,
    user: AuthUser,
    kind: Kind,
    body: Result<Json<RecordRequest>, JsonRejection>,
) -> Result<Json<Me>, ApiError> {
    let Json(req) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        service::record(db, state.storage.as_deref(), &user, kind, &req.key).await?,
    ))
}

/// `POST /api/v1/me/photo/upload`: a signed form for the profile photo.
pub async fn photo_upload(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<UploadRequest>, JsonRejection>,
) -> Result<Json<UploadForm>, ApiError> {
    upload(state, user, Kind::Photo, body).await
}

/// `POST /api/v1/me/photo`: records the uploaded profile photo.
pub async fn photo_add(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<RecordRequest>, JsonRejection>,
) -> Result<Json<Me>, ApiError> {
    record(state, user, Kind::Photo, body).await
}

/// `DELETE /api/v1/me/photo`
pub async fn photo_remove(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Me>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        service::remove_photo(db, state.storage.as_deref(), &user).await?,
    ))
}

/// `POST /api/v1/me/certificate/upload`: a signed form for the certificate (private bucket).
pub async fn certificate_upload(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<UploadRequest>, JsonRejection>,
) -> Result<Json<UploadForm>, ApiError> {
    upload(state, user, Kind::Certificate, body).await
}

/// `POST /api/v1/me/certificate`: records the uploaded certificate.
pub async fn certificate_add(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<RecordRequest>, JsonRejection>,
) -> Result<Json<Me>, ApiError> {
    record(state, user, Kind::Certificate, body).await
}

/// `GET /api/v1/admin/sellers/{id}/certificate`: a signed address, valid 5 minutes (admins only).
pub async fn certificate_link(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<Json<Link>, ApiError> {
    if !user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    let url = service::certificate_link(db, state.storage.as_deref(), &user, &id).await?;
    Ok(Json(Link { url }))
}
