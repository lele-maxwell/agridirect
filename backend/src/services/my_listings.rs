//! Rules for a seller's own listings and for the admin's listing review.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::my_listing::{ListingInput, ListingReview, MyListing, Quota},
    repositories::{bundles, my_listings as repo, rules as rules_repo},
    services::{audit, listings::is_uuid, photos::attach},
    storage::Storage,
};

const UNITS: [&str; 5] = ["kg", "tonne", "bag", "crate", "bunch"];
const BIG: f64 = 1_000_000_000.0;

/// True for a real calendar date written `YYYY-MM-DD`.
fn is_date(s: &str) -> bool {
    let parts: Vec<&str> = s.split('-').collect();
    let [y, m, d] = parts[..] else { return false };
    if y.len() != 4 || m.len() != 2 || d.len() != 2 {
        return false;
    }
    let (Ok(y), Ok(m), Ok(d)) = (y.parse::<u32>(), m.parse::<u32>(), d.parse::<u32>()) else {
        return false;
    };
    let leap = (y % 4 == 0 && y % 100 != 0) || y % 400 == 0;
    let days = match m {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 if leap => 29,
        2 => 28,
        _ => return false,
    };
    (1..=days).contains(&d)
}

/// Trims the texts and refuses anything that is not a sensible listing (no database needed).
pub fn clean_listing(mut l: ListingInput) -> Result<ListingInput, ApiError> {
    l.category = l.category.trim().to_string();
    l.title = l.title.trim().to_string();
    l.description = l.description.trim().to_string();
    l.available_until = l.available_until.trim().to_string();
    let title_len = l.title.chars().count();
    if !(2..=80).contains(&title_len) || l.title.chars().any(char::is_control) {
        return Err(ApiError::BadRequest("invalid_title"));
    }
    if l.description.chars().count() > 600 {
        return Err(ApiError::BadRequest("invalid_description"));
    }
    if !UNITS.contains(&l.unit.as_str()) {
        return Err(ApiError::BadRequest("invalid_unit"));
    }
    let positive = |n: f64| n.is_finite() && n > 0.0 && n <= BIG;
    if !positive(l.quantity) || !positive(l.min_order_qty) || l.min_order_qty > l.quantity {
        return Err(ApiError::BadRequest("invalid_quantity"));
    }
    if let Some(p) = l.price
        && !(p.is_finite() && (0.0..=BIG).contains(&p))
    {
        return Err(ApiError::BadRequest("invalid_price"));
    }
    if let Some(k) = &l.client_key
        && !is_uuid(k)
    {
        return Err(ApiError::BadRequest("invalid_client_key"));
    }
    if !is_date(&l.available_until) {
        return Err(ApiError::BadRequest("invalid_date"));
    }
    Ok(l)
}

fn check_id(user: &AuthUser) -> Result<(), ApiError> {
    if is_uuid(&user.id) {
        Ok(())
    } else {
        Err(ApiError::Unauthorized)
    }
}

/// Only approved sellers (not admins, not people still waiting) have listings.
/// How many spaces the seller has and has used.
pub async fn quota(db: &PgPool, user: &AuthUser) -> Result<Quota, ApiError> {
    require_seller(db, user).await?;
    let (limit, bundle_until) = limit_for(db, &user.id).await?;
    let used = repo::used_spaces(db, &user.id).await?;
    Ok(Quota {
        limit,
        used,
        left: (i64::from(limit) - used).max(0),
        bundle_until,
    })
}

/// The seller's limit: the team's own number for them if there is one, else the free listings plus
/// the spaces of every bundle still running. Also when the last running bundle ends.
async fn limit_for(db: &PgPool, owner: &str) -> Result<(i32, Option<String>), ApiError> {
    let (extra, until) = bundles::active(db, owner).await?;
    let limit = match repo::limit_override(db, owner).await? {
        Some(own) => own,
        None => {
            let free = rules_repo::get(db).await?.free_listings;
            free.saturating_add(i32::try_from(extra).unwrap_or(0))
        }
    };
    Ok((limit, until))
}

pub async fn require_seller(db: &PgPool, user: &AuthUser) -> Result<(), ApiError> {
    check_id(user)?;
    if repo::is_approved_seller(db, &user.id).await? {
        Ok(())
    } else {
        Err(ApiError::Forbidden)
    }
}

async fn checked(db: &PgPool, l: ListingInput) -> Result<ListingInput, ApiError> {
    let l = clean_listing(l)?;
    if !repo::date_ok(db, &l.available_until).await? {
        return Err(ApiError::BadRequest("invalid_date"));
    }
    Ok(l)
}

/// One of the seller's listings, with its photos.
pub async fn one(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
    id: &str,
) -> Result<MyListing, ApiError> {
    let mut found = vec![
        repo::find_mine(db, &user.id, id)
            .await?
            .ok_or(ApiError::NotFound)?,
    ];
    attach(db, store, &mut found).await?;
    found.pop().ok_or(ApiError::Internal)
}

pub async fn list_mine(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
) -> Result<Vec<MyListing>, ApiError> {
    require_seller(db, user).await?;
    let mut all = repo::list_mine(db, &user.id).await?;
    attach(db, store, &mut all).await?;
    Ok(all)
}

pub async fn create(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
    l: ListingInput,
) -> Result<MyListing, ApiError> {
    require_seller(db, user).await?;
    let l = checked(db, l).await?;
    let id = match repo::create(db, &user.id, &l).await? {
        Some(id) => id,
        // Nothing was made: either this is a retry of a listing that exists, or the category is wrong.
        None => match &l.client_key {
            Some(k) => repo::id_by_client_key(db, &user.id, k)
                .await?
                .ok_or(ApiError::BadRequest("invalid_category"))?,
            None => return Err(ApiError::BadRequest("invalid_category")),
        },
    };
    one(db, store, user, &id).await
}

/// Does this change show buyers a different product? Title, type, description, unit and price do;
/// quantity, minimum order and the date do not. Photos are handled on their own.
pub fn needs_review(old: &MyListing, new: &ListingInput) -> bool {
    old.title != new.title
        || old.category != new.category
        || old.description != new.description
        || old.unit != new.unit
        || old.price != new.price
}

pub async fn update(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
    id: &str,
    l: ListingInput,
) -> Result<MyListing, ApiError> {
    require_seller(db, user).await?;
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    let l = checked(db, l).await?;
    // A live or paused listing: small changes stay live, big ones go back to the team.
    if let Some(m) = repo::find_mine(db, &user.id, id).await?
        && (m.status == "active" || m.status == "paused")
    {
        let review = needs_review(&m, &l);
        if !repo::update_live(db, &user.id, id, &l, review).await? {
            return Err(ApiError::BadRequest("invalid_category"));
        }
        return one(db, store, user, id).await;
    }
    if !repo::update(db, &user.id, id, &l).await? {
        // Not theirs, not found, a bad category, or already sent for review.
        return match repo::find_mine(db, &user.id, id).await? {
            None => Err(ApiError::NotFound),
            Some(m) if m.status == "draft" || m.status == "rejected" => {
                Err(ApiError::BadRequest("invalid_category"))
            }
            Some(_) => Err(ApiError::Conflict("not_editable")),
        };
    }
    one(db, store, user, id).await
}

pub async fn submit(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
    id: &str,
) -> Result<MyListing, ApiError> {
    require_seller(db, user).await?;
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    let (limit, _) = limit_for(db, &user.id).await?;
    if !repo::submit(db, &user.id, id, limit).await? {
        return match repo::find_mine(db, &user.id, id).await? {
            None => Err(ApiError::NotFound),
            // A draft that could not be sent: the seller has used every free space.
            Some(m) if m.status == "draft" => Err(ApiError::Conflict("listing_limit_reached")),
            Some(_) => Err(ApiError::Conflict("not_a_draft")),
        };
    }
    one(db, store, user, id).await
}

fn require_admin(user: &AuthUser) -> Result<(), ApiError> {
    if user.has_role("admin") {
        Ok(())
    } else {
        Err(ApiError::Forbidden)
    }
}

pub async fn for_review(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
    status: &str,
) -> Result<Vec<ListingReview>, ApiError> {
    require_admin(user)?;
    if !["pending_review", "active", "rejected"].contains(&status) {
        return Err(ApiError::BadRequest("invalid_status"));
    }
    let mut all = repo::list_for_review(db, status).await?;
    attach(db, store, &mut all).await?;
    Ok(all)
}

pub async fn review(db: &PgPool, user: &AuthUser, id: &str, approve: bool) -> Result<(), ApiError> {
    require_admin(user)?;
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    if repo::review(db, id, approve).await? {
        let action = if approve {
            "listing_approve"
        } else {
            "listing_reject"
        };
        audit::note(db, user, action, "listing", id, None).await;
        Ok(())
    } else {
        Err(ApiError::NotFound)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn good() -> ListingInput {
        ListingInput {
            category: " cocoa ".into(),
            title: " Dry cocoa beans ".into(),
            description: String::new(),
            quantity: 50.0,
            unit: "bag".into(),
            min_order_qty: 5.0,
            price: Some(1400.0),
            available_until: "2027-03-01".into(),
            client_key: None,
        }
    }

    #[test]
    fn a_good_listing_is_trimmed() {
        let l = clean_listing(good()).unwrap();
        assert_eq!(l.title, "Dry cocoa beans");
        assert_eq!(l.category, "cocoa");
    }

    #[test]
    fn bad_listings_are_refused() {
        let cases: Vec<fn(&mut ListingInput)> = vec![
            |l| l.title = "x".into(),
            |l| l.unit = "ton".into(),
            |l| l.quantity = 0.0,
            |l| l.quantity = f64::NAN,
            |l| l.min_order_qty = 60.0,
            |l| l.price = Some(-1.0),
            |l| l.available_until = "2027-02-30".into(),
            |l| l.available_until = "1/3/2027".into(),
            |l| l.description = "x".repeat(601),
            |l| l.client_key = Some("not-a-uuid".into()),
        ];
        for change in cases {
            let mut l = good();
            change(&mut l);
            assert!(clean_listing(l).is_err());
        }
    }

    fn live(l: &ListingInput) -> MyListing {
        MyListing {
            id: String::new(),
            category: l.category.clone(),
            title: l.title.clone(),
            description: l.description.clone(),
            quantity: l.quantity,
            unit: l.unit.clone(),
            min_order_qty: l.min_order_qty,
            price: l.price,
            available_until: l.available_until.clone(),
            status: "active".into(),
            needs_confirmation: false,
            team_reminded: false,
            updated_at: String::new(),
            views: 0,
            contact_taps: 0,
            photos: vec![],
        }
    }

    #[test]
    fn only_big_changes_go_back_to_review() {
        let old = good();
        let current = live(&old);
        let mut small = good();
        small.quantity += 10.0;
        small.min_order_qty = 1.0;
        small.available_until = "2099-01-01".into();
        assert!(!needs_review(&current, &small));
        for change in [
            |l: &mut ListingInput| l.title = "Other".into(),
            |l: &mut ListingInput| l.category = "coffee".into(),
            |l: &mut ListingInput| l.description = "New words".into(),
            |l: &mut ListingInput| l.unit = "kg".into(),
            |l: &mut ListingInput| l.price = Some(9999.0),
        ] {
            let mut big = good();
            change(&mut big);
            assert!(needs_review(&current, &big));
        }
    }

    #[test]
    fn dates_follow_the_calendar() {
        assert!(is_date("2028-02-29"));
        assert!(!is_date("2027-02-29"));
        assert!(!is_date("2027-13-01"));
        assert!(!is_date("2027-1-01"));
    }
}
