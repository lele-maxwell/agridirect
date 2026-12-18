//! The admin's overview.

use sqlx::PgPool;

use crate::{
    auth::AuthUser, error::ApiError, models::admin::Overview, repositories::overview as repo,
    services::profiles::require_admin,
};

pub async fn overview(db: &PgPool, user: &AuthUser) -> Result<Overview, ApiError> {
    require_admin(user)?;
    Ok(repo::counts(db).await?)
}
