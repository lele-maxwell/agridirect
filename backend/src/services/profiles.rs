//! Rules about people: who they are and what they may do.

use sqlx::PgPool;

use crate::{
    auth::AuthUser, error::ApiError, models::profile::Me, repositories::profiles as repo,
    services::listings::is_uuid,
};

pub async fn me(db: &PgPool, user: AuthUser) -> Result<Me, ApiError> {
    // The id comes from a checked token, but a wrong shape must not become a database error.
    if !is_uuid(&user.id) {
        return Err(ApiError::Unauthorized);
    }
    let profile = repo::find_profile(db, &user.id).await?;
    Ok(Me {
        id: user.id,
        phone: user.phone,
        roles: user.roles,
        profile,
    })
}
