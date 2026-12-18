//! The admin's stale listings and the Remind button.

use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};

use crate::{
    auth::AuthUser, error::ApiError, models::admin::StaleListing, services::stale as service,
    state::AppState,
};

fn admin_only(user: &AuthUser) -> Result<(), ApiError> {
    if user.has_role("admin") {
        Ok(())
    } else {
        Err(ApiError::Forbidden)
    }
}

/// `GET /api/v1/admin/stale-listings`
pub async fn list(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Vec<StaleListing>>, ApiError> {
    admin_only(&user)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::list(db, &user).await?))
}

/// `POST /api/v1/admin/listings/{id}/remind`
pub async fn remind(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    admin_only(&user)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::remind(db, &user, &id).await?;
    Ok(StatusCode::NO_CONTENT)
}
