//! The admin's stale listings and the Remind button.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::admin::StaleListing,
    repositories::stale::{self as repo, Reminded},
    services::{listings::is_uuid, profiles::require_admin},
};

pub async fn list(db: &PgPool, user: &AuthUser) -> Result<Vec<StaleListing>, ApiError> {
    require_admin(user)?;
    Ok(repo::list(db).await?)
}

pub async fn remind(db: &PgPool, user: &AuthUser, id: &str) -> Result<(), ApiError> {
    require_admin(user)?;
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    match repo::remind(db, (&user.id, &user.phone), id).await? {
        Reminded::Yes => Ok(()),
        Reminded::NotFound => Err(ApiError::NotFound),
        Reminded::TooSoon => Err(ApiError::Conflict("reminded_recently")),
    }
}
