//! Rules for pausing, resuming, selling out, renewing and deleting a seller's own listing.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::my_listing::MyListing,
    repositories::{listing_actions as repo, my_listings},
    services::{listings::is_uuid, my_listings as mine},
    storage::Storage,
};

pub use repo::Action;

pub async fn act(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
    id: &str,
    action: Action,
) -> Result<MyListing, ApiError> {
    mine::require_seller(db, user).await?;
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    if !repo::apply(db, &user.id, id, action).await? {
        return match my_listings::find_mine(db, &user.id, id).await? {
            None => Err(ApiError::NotFound),
            // A paused listing whose date has passed: renew it instead.
            Some(m) if action == Action::Resume && m.status == "paused" => {
                Err(ApiError::Conflict("listing_expired"))
            }
            Some(_) => Err(ApiError::Conflict("not_allowed_now")),
        };
    }
    mine::one(db, store, user, id).await
}

pub async fn delete(db: &PgPool, user: &AuthUser, id: &str) -> Result<(), ApiError> {
    mine::require_seller(db, user).await?;
    if !is_uuid(id) || !repo::delete(db, &user.id, id).await? {
        return Err(ApiError::NotFound);
    }
    Ok(())
}
