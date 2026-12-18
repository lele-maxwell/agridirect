//! The admin's overview numbers.

use axum::{Json, extract::State};

use crate::{
    auth::AuthUser, error::ApiError, models::admin::Overview, services::overview as service,
    state::AppState,
};

/// `GET /api/v1/admin/overview`
pub async fn overview(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Overview>, ApiError> {
    if !user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::overview(db, &user).await?))
}
