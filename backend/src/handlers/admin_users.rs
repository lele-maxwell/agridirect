//! Admin routes for the users list, suspending and blocking, and the activity log.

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
        admin::{Activity, AdminUser},
        profile::Reason,
    },
    services::admin_users as service,
    state::AppState,
};

#[derive(Deserialize)]
pub struct UsersQuery {
    kind: Option<String>,
    q: Option<String>,
}

fn admin_only(user: &AuthUser) -> Result<(), ApiError> {
    // Checked before the database, so a non-admin never learns whether it is up.
    if user.has_role("admin") {
        Ok(())
    } else {
        Err(ApiError::Forbidden)
    }
}

/// `GET /api/v1/admin/users?kind=all|farmer|cooperative|buyer|pending|suspended&q=text`
pub async fn users(
    State(state): State<AppState>,
    user: AuthUser,
    Query(q): Query<UsersQuery>,
) -> Result<Json<Vec<AdminUser>>, ApiError> {
    admin_only(&user)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        service::users(db, &user, q.kind.as_deref(), q.q.as_deref()).await?,
    ))
}

/// `POST /api/v1/admin/users/{id}/suspend` with `{ "reason": "..." }`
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

/// `POST /api/v1/admin/users/{id}/reactivate`
pub async fn reactivate(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<StatusCode, ApiError> {
    admin_only(&user)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    service::reactivate(db, &user, &id).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// `GET /api/v1/admin/activity`: the latest 100 admin decisions.
pub async fn activity(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Vec<Activity>>, ApiError> {
    admin_only(&user)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::activity(db, &user).await?))
}
