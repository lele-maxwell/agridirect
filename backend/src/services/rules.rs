//! The platform rules: read by the admin and by the seller's limit, changed by the admin.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::rules::Rules,
    repositories::rules as repo,
    services::{audit, profiles::require_admin},
};

pub const FREE_LISTINGS: std::ops::RangeInclusive<i32> = 1..=100;
pub const REMINDER_DAYS: std::ops::RangeInclusive<i32> = 3..=60;
pub const BUNDLE_SLOTS: std::ops::RangeInclusive<i32> = 1..=100;
pub const BUNDLE_PRICE: std::ops::RangeInclusive<i32> = 100..=1_000_000;
pub const BUNDLE_DAYS: std::ops::RangeInclusive<i32> = 1..=365;

pub async fn get(db: &PgPool, user: &AuthUser) -> Result<Rules, ApiError> {
    require_admin(user)?;
    Ok(repo::get(db).await?)
}

/// Both numbers must be in range; the server never trusts the form.
pub fn check(rules: Rules) -> Result<Rules, ApiError> {
    if !FREE_LISTINGS.contains(&rules.free_listings) {
        return Err(ApiError::BadRequest("invalid_free_listings"));
    }
    if !REMINDER_DAYS.contains(&rules.reminder_days) {
        return Err(ApiError::BadRequest("invalid_reminder_days"));
    }
    if !BUNDLE_SLOTS.contains(&rules.bundle_slots) {
        return Err(ApiError::BadRequest("invalid_bundle_slots"));
    }
    if !BUNDLE_PRICE.contains(&rules.bundle_price) {
        return Err(ApiError::BadRequest("invalid_bundle_price"));
    }
    if !BUNDLE_DAYS.contains(&rules.bundle_days) {
        return Err(ApiError::BadRequest("invalid_bundle_days"));
    }
    Ok(rules)
}

pub async fn save(db: &PgPool, user: &AuthUser, rules: Rules) -> Result<Rules, ApiError> {
    require_admin(user)?;
    let rules = check(rules)?;
    let id = repo::save(db, rules).await?;
    let detail = format!(
        "{} free, {} days, bundle {} listings, {} XAF, {} days",
        rules.free_listings,
        rules.reminder_days,
        rules.bundle_slots,
        rules.bundle_price,
        rules.bundle_days
    );
    audit::note(db, user, "rules_save", "rules", &id, Some(&detail)).await;
    Ok(rules)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rules(free: i32, days: i32) -> Rules {
        Rules {
            free_listings: free,
            reminder_days: days,
            bundle_slots: 5,
            bundle_price: 1000,
            bundle_days: 30,
        }
    }

    #[test]
    fn numbers_in_range_pass() {
        assert!(check(rules(10, 14)).is_ok());
        assert!(check(rules(1, 3)).is_ok());
        assert!(check(rules(100, 60)).is_ok());
    }

    #[test]
    fn numbers_out_of_range_are_refused() {
        assert!(check(rules(0, 14)).is_err());
        assert!(check(rules(101, 14)).is_err());
        assert!(check(rules(10, 2)).is_err());
        assert!(check(rules(10, 61)).is_err());
        assert!(check(rules(-1, -1)).is_err());
    }

    #[test]
    fn bundle_numbers_are_checked() {
        let ok = rules(10, 14);
        assert!(
            check(Rules {
                bundle_slots: 0,
                ..ok
            })
            .is_err()
        );
        assert!(
            check(Rules {
                bundle_price: 99,
                ..ok
            })
            .is_err()
        );
        assert!(
            check(Rules {
                bundle_price: 1_000_001,
                ..ok
            })
            .is_err()
        );
        assert!(
            check(Rules {
                bundle_days: 0,
                ..ok
            })
            .is_err()
        );
        assert!(
            check(Rules {
                bundle_days: 366,
                ..ok
            })
            .is_err()
        );
        assert!(
            check(Rules {
                bundle_slots: 100,
                bundle_price: 100,
                bundle_days: 365,
                ..ok
            })
            .is_ok()
        );
    }
}
