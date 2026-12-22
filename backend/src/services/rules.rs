//! The platform rules: read by the admin and by the seller's limit, changed by the admin.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::{
        bundle::Pack,
        rules::{Rules, RulesForm},
    },
    repositories::rules as repo,
    services::{audit, profiles::require_admin},
};

pub const FREE_LISTINGS: std::ops::RangeInclusive<i32> = 1..=100;
pub const REMINDER_DAYS: std::ops::RangeInclusive<i32> = 3..=60;
pub const BUNDLE_DAYS: std::ops::RangeInclusive<i32> = 1..=365;
/// There are always this many packs; the team changes what is in them.
pub const PACKS: usize = 4;
pub const PACK_SLOTS: std::ops::RangeInclusive<i32> = 1..=500;
pub const PACK_PRICE: std::ops::RangeInclusive<i32> = 100..=1_000_000;

pub async fn get(db: &PgPool, user: &AuthUser) -> Result<RulesForm, ApiError> {
    require_admin(user)?;
    Ok(RulesForm {
        rules: repo::get(db).await?,
        packs: repo::packs(db).await?,
    })
}

/// Every number must be in range; the server never trusts the form.
pub fn check(rules: Rules) -> Result<Rules, ApiError> {
    if !FREE_LISTINGS.contains(&rules.free_listings) {
        return Err(ApiError::BadRequest("invalid_free_listings"));
    }
    if !REMINDER_DAYS.contains(&rules.reminder_days) {
        return Err(ApiError::BadRequest("invalid_reminder_days"));
    }
    if !BUNDLE_DAYS.contains(&rules.bundle_days) {
        return Err(ApiError::BadRequest("invalid_bundle_days"));
    }
    Ok(rules)
}

/// Four packs in range, each bigger and dearer than the one before, and never dearer per listing.
pub fn check_packs(packs: &[Pack]) -> Result<(), ApiError> {
    let in_range = |p: &Pack| PACK_SLOTS.contains(&p.slots) && PACK_PRICE.contains(&p.price);
    if packs.len() != PACKS || !packs.iter().all(in_range) {
        return Err(ApiError::BadRequest("invalid_packs"));
    }
    let grows = |w: &[Pack]| {
        let (small, big) = (w[0], w[1]);
        big.slots > small.slots
            && big.price > small.price
            && i64::from(big.price) * i64::from(small.slots)
                <= i64::from(small.price) * i64::from(big.slots)
    };
    if !packs.windows(2).all(grows) {
        return Err(ApiError::BadRequest("invalid_packs_order"));
    }
    Ok(())
}

pub async fn save(db: &PgPool, user: &AuthUser, form: RulesForm) -> Result<RulesForm, ApiError> {
    require_admin(user)?;
    let rules = check(form.rules)?;
    check_packs(&form.packs)?;
    let id = repo::save(db, rules, &form.packs).await?;
    let packs: Vec<String> = form
        .packs
        .iter()
        .map(|p| format!("{} for {} XAF", p.slots, p.price))
        .collect();
    let detail = format!(
        "{} free, {} days, bundles {} ({} days)",
        rules.free_listings,
        rules.reminder_days,
        packs.join(", "),
        rules.bundle_days
    );
    audit::note(db, user, "rules_save", "rules", &id, Some(&detail)).await;
    Ok(form)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rules(free: i32, days: i32) -> Rules {
        Rules {
            free_listings: free,
            reminder_days: days,
            bundle_days: 30,
        }
    }

    fn packs(list: [(i32, i32); 4]) -> Vec<Pack> {
        list.map(|(slots, price)| Pack { slots, price }).to_vec()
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
        for bundle_days in [0, 366] {
            assert!(
                check(Rules {
                    bundle_days,
                    ..rules(10, 14)
                })
                .is_err()
            );
        }
    }

    #[test]
    fn good_packs_pass() {
        assert!(check_packs(&packs([(5, 1000), (15, 2700), (30, 4800), (60, 8400)])).is_ok());
        // no discount at all is allowed
        assert!(check_packs(&packs([(5, 1000), (10, 2000), (15, 3000), (20, 4000)])).is_ok());
    }

    #[test]
    fn packs_out_of_range_or_missing_are_refused() {
        assert!(check_packs(&packs([(0, 1000), (15, 2700), (30, 4800), (60, 8400)])).is_err());
        assert!(check_packs(&packs([(5, 99), (15, 200), (30, 300), (60, 400)])).is_err());
        assert!(check_packs(&packs([(5, 1000), (15, 2700), (30, 4800), (501, 8400)])).is_err());
        assert!(check_packs(&packs([(5, 1000), (15, 2700), (30, 4800), (60, 8400)])[..3]).is_err());
        assert!(check_packs(&[]).is_err());
    }

    #[test]
    fn a_bigger_pack_is_never_smaller_cheaper_or_worse_value() {
        // same size twice
        assert!(check_packs(&packs([(5, 1000), (5, 1100), (30, 4800), (60, 8400)])).is_err());
        // bigger but cheaper in total
        assert!(check_packs(&packs([(5, 1000), (15, 2700), (30, 2600), (60, 5000)])).is_err());
        // bigger but dearer per listing
        assert!(check_packs(&packs([(5, 1000), (15, 3001), (30, 4800), (60, 8400)])).is_err());
    }
}
