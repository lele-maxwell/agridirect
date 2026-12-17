//! Admin routes: the review queue of new sellers. Admins only (the Keycloak `admin` role).

use axum::{
    Json,
    extract::{Path, Query, State, rejection::JsonRejection},
    http::StatusCode,
};
use serde::Deserialize;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::{
        my_listing::ListingReview,
        profile::{Reason, SellerReview},
    },
    services::{my_listings as listings, profiles as service},
    state::AppState,
};

#[derive(Deserialize)]
pub struct StatusQuery {
    status: Option<String>,
}

/// `GET /api/v1/admin/sellers?status=pending`
pub async fn sellers(
    State(state): State<AppState>,
    user: AuthUser,
    Query(q): Query<StatusQuery>,
) -> Result<Json<Vec<SellerReview>>, ApiError> {
    // The role is checked first, so a non-admin never learns whether the database is up.
    if !user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    let status = q.status.as_deref().unwrap_or("pending");
    Ok(Json(service::sellers_for_review(db, &user, status).await?))
}

/// `POST /api/v1/admin/sellers/{id}/approve`
pub async fn approve(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    if !user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::approve(db, &user, &id).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// `POST /api/v1/admin/sellers/{id}/reject` with `{ "reason": "..." }`
pub async fn reject(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    body: Result<Json<Reason>, JsonRejection>,
) -> Result<StatusCode, ApiError> {
    if !user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    let reason = reason_of(body)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::reject(db, &user, &id, &reason).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// `POST /api/v1/admin/sellers/{id}/changes` with `{ "reason": "..." }`: asks a waiting seller
/// to fix something; they stay in the queue and see the reason.
pub async fn changes(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    body: Result<Json<Reason>, JsonRejection>,
) -> Result<StatusCode, ApiError> {
    if !user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    let reason = reason_of(body)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::ask_changes(db, &user, &id, &reason).await?;
    Ok(StatusCode::NO_CONTENT)
}

fn reason_of(body: Result<Json<Reason>, JsonRejection>) -> Result<String, ApiError> {
    let Json(r) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    service::clean_reason(r)
}

/// `GET /api/v1/admin/listings?status=pending_review|active|rejected`
pub async fn listings(
    State(state): State<AppState>,
    user: AuthUser,
    Query(q): Query<StatusQuery>,
) -> Result<Json<Vec<ListingReview>>, ApiError> {
    if !user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    let status = q.status.as_deref().unwrap_or("pending_review");
    Ok(Json(
        listings::for_review(db, state.storage.as_deref(), &user, status).await?,
    ))
}

/// `POST /api/v1/admin/listings/{id}/approve`
pub async fn approve_listing(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    decide_listing(state, user, id, true).await
}

/// `POST /api/v1/admin/listings/{id}/reject`
pub async fn reject_listing(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    decide_listing(state, user, id, false).await
}

async fn decide_listing(
    state: AppState,
    user: AuthUser,
    id: String,
    approve: bool,
) -> Result<StatusCode, ApiError> {
    if !user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    listings::review(db, &user, &id, approve).await?;
    Ok(StatusCode::NO_CONTENT)
}
