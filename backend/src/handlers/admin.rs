//! Admin routes: the review queue of new sellers. Admins only (the Keycloak `admin` role).

use axum::{
    Json,
    extract::{Path, Query, State},
    http::StatusCode,
};
use serde::Deserialize;

use crate::{
    auth::AuthUser, error::ApiError, models::profile::SellerReview, services::profiles as service,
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
    decide(state, user, id, true).await
}

/// `POST /api/v1/admin/sellers/{id}/reject`
pub async fn reject(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    decide(state, user, id, false).await
}

async fn decide(
    state: AppState,
    user: AuthUser,
    id: String,
    approve: bool,
) -> Result<StatusCode, ApiError> {
    if !user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::review(db, &user, &id, approve).await?;
    Ok(StatusCode::NO_CONTENT)
}
