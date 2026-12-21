//! A seller's Alerts and marking them seen.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::alert::Alerts,
    repositories::{alerts as repo, my_listings::REMINDER_DAYS},
    services::listings::is_uuid,
};

fn check_id(user: &AuthUser) -> Result<(), ApiError> {
    if is_uuid(&user.id) {
        Ok(())
    } else {
        Err(ApiError::Unauthorized)
    }
}

pub async fn list(db: &PgPool, user: &AuthUser) -> Result<Alerts, ApiError> {
    check_id(user)?;
    Ok(Alerts {
        seen_at: repo::seen_at(db, &user.id).await?,
        items: repo::for_seller(db, &user.id, REMINDER_DAYS).await?,
    })
}

pub async fn mark_seen(db: &PgPool, user: &AuthUser) -> Result<(), ApiError> {
    check_id(user)?;
    Ok(repo::mark_seen(db, &user.id).await?)
}
