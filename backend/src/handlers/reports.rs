//! Buyer reports of listings, and the admin's list and actions.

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
        profile::Reason,
        report::{AdminReport, ReportInput},
    },
    services::reports as service,
    state::AppState,
};

fn admin_only(user: &AuthUser) -> Result<(), ApiError> {
    if user.has_role("admin") {
        Ok(())
    } else {
        Err(ApiError::Forbidden)
    }
}

#[derive(Deserialize)]
pub struct Filter {
    status: Option<String>,
}

/// `POST /api/v1/reports`: a buyer reports a public listing.
pub async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<ReportInput>, JsonRejection>,
) -> Result<StatusCode, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::report(db, &user, input).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// `GET /api/v1/admin/reports?status=open|handled`
pub async fn list(
    State(state): State<AppState>,
    user: AuthUser,
    Query(f): Query<Filter>,
) -> Result<Json<Vec<AdminReport>>, ApiError> {
    admin_only(&user)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    let status = f.status.as_deref().unwrap_or("open");
    Ok(Json(service::list(db, &user, status).await?))
}

/// `POST /api/v1/admin/reports/{listing_id}/dismiss`
pub async fn dismiss(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    admin_only(&user)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::dismiss(db, &user, &id).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// `POST /api/v1/admin/reports/{listing_id}/hide`
pub async fn hide(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    admin_only(&user)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::hide(db, &user, &id).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// `POST /api/v1/admin/reports/{listing_id}/suspend` with `{ "reason": "..." }`
pub async fn suspend(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    body: Result<Json<Reason>, JsonRejection>,
) -> Result<StatusCode, ApiError> {
    admin_only(&user)?;
    let Json(reason) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::suspend(db, &user, &id, reason).await?;
    Ok(StatusCode::NO_CONTENT)
}
