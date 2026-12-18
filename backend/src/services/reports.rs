//! Buyer reports: who may send one, and what the admin does with them.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::{
        profile::Reason,
        report::{AdminReport, ReportInput},
    },
    repositories::{contacts, reports as repo},
    services::{
        admin_users as users,
        contacts::clean_name,
        listings::is_uuid,
        profiles::{check_id, require_admin},
    },
};

pub const REASONS: [&str; 5] = [
    "unavailable",
    "wrong_details",
    "advance_payment",
    "fake",
    "other",
];

pub async fn report(db: &PgPool, user: &AuthUser, input: ReportInput) -> Result<(), ApiError> {
    check_id(user)?;
    if user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    if !REASONS.contains(&input.reason.as_str()) {
        return Err(ApiError::BadRequest("invalid_reason"));
    }
    if !is_uuid(&input.listing_id) {
        return Err(ApiError::NotFound);
    }
    // Only a listing that is public now can be reported.
    let target = contacts::contactable(db, &input.listing_id)
        .await?
        .ok_or(ApiError::NotFound)?;
    if target.seller_id == user.id {
        return Err(ApiError::BadRequest("own_listing"));
    }
    // The first report makes a buyer profile from the name, as the first contact does.
    match contacts::buyer(db, &user.id).await? {
        Some((_, status)) if status == "suspended" => return Err(ApiError::Forbidden),
        Some(_) => {}
        None => {
            let name = input
                .buyer_name
                .as_deref()
                .and_then(clean_name)
                .ok_or(ApiError::BadRequest("name_needed"))?;
            if !contacts::create_buyer(db, &user.id, &user.phone, &name, "en").await? {
                return Err(ApiError::Conflict("phone_in_use"));
            }
        }
    }
    if repo::recent_count(db, &user.id).await? >= repo::DAILY_LIMIT {
        return Err(ApiError::Conflict("too_many_reports"));
    }
    if !repo::add(db, &user.id, &input.listing_id, &input.reason).await? {
        return Err(ApiError::Conflict("already_reported"));
    }
    Ok(())
}

pub async fn list(
    db: &PgPool,
    user: &AuthUser,
    status: &str,
) -> Result<Vec<AdminReport>, ApiError> {
    require_admin(user)?;
    let open = match status {
        "open" => true,
        "handled" => false,
        _ => return Err(ApiError::BadRequest("invalid_status")),
    };
    Ok(repo::list(db, open).await?)
}

fn admin(user: &AuthUser) -> (&str, &str) {
    (&user.id, &user.phone)
}

fn done(o: repo::Outcome) -> Result<(), ApiError> {
    match o {
        repo::Outcome::Done => Ok(()),
        repo::Outcome::NoneOpen => Err(ApiError::NotFound),
    }
}

fn check_listing(id: &str) -> Result<(), ApiError> {
    if is_uuid(id) {
        Ok(())
    } else {
        Err(ApiError::NotFound)
    }
}

pub async fn dismiss(db: &PgPool, user: &AuthUser, listing: &str) -> Result<(), ApiError> {
    require_admin(user)?;
    check_listing(listing)?;
    done(
        repo::close(
            db,
            admin(user),
            listing,
            "dismissed",
            Some("report_dismiss"),
        )
        .await?,
    )
}

pub async fn hide(db: &PgPool, user: &AuthUser, listing: &str) -> Result<(), ApiError> {
    require_admin(user)?;
    check_listing(listing)?;
    done(
        repo::close(
            db,
            admin(user),
            listing,
            "listing_hidden",
            Some("report_hide"),
        )
        .await?,
    )
}

/// Suspends the listing's seller (with the usual reason and activity entry), then closes the
/// reports. Nothing is closed if the suspension cannot be done. A seller who is already suspended
/// just has the reports closed.
pub async fn suspend(
    db: &PgPool,
    user: &AuthUser,
    listing: &str,
    reason: Reason,
) -> Result<(), ApiError> {
    require_admin(user)?;
    check_listing(listing)?;
    let (seller, status) = repo::seller_of(db, listing)
        .await?
        .ok_or(ApiError::NotFound)?;
    // A seller already suspended (for example by an earlier click that stopped halfway) only
    // needs the reports closed.
    if status != "suspended" {
        users::suspend(db, user, &seller, reason).await?;
    }
    done(repo::close(db, admin(user), listing, "seller_suspended", None).await?)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn there_are_five_fixed_reasons() {
        assert_eq!(REASONS.len(), 5);
        assert!(REASONS.contains(&"advance_payment"));
        assert!(!REASONS.contains(&"spam"));
    }
}
