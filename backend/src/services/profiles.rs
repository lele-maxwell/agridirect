//! Rules about people: who they are and what they may do.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::profile::{CooperativeInput, Me, Reason, Registration, SellerReview, ShopInput},
    repositories::profiles::{self as repo, Created, Edited, ShopEdit},
    services::{audit, listings::is_uuid},
    storage::{MEDIA_BUCKET, Storage},
};

pub fn check_id(user: &AuthUser) -> Result<(), ApiError> {
    // The id comes from a checked token, but a wrong shape must not become a database error.
    if is_uuid(&user.id) {
        Ok(())
    } else {
        Err(ApiError::Unauthorized)
    }
}

pub async fn me(db: &PgPool, store: Option<&Storage>, user: AuthUser) -> Result<Me, ApiError> {
    check_id(&user)?;
    let mut profile = repo::find_profile(db, &user.id).await?;
    if let Some(p) = profile.as_mut().filter(|p| p.role == "cooperative") {
        p.cooperative = repo::cooperative_of(db, &user.id).await?;
        p.has_certificate = repo::has_certificate(db, &user.id).await?;
    }
    if let Some(p) = profile.as_mut() {
        p.photo_url = store
            .zip(p.photo_key.as_deref())
            .map(|(s, k)| s.public_file_url(MEDIA_BUCKET, k));
    }
    Ok(Me {
        id: user.id,
        phone: user.phone,
        roles: user.roles,
        profile,
    })
}

const REGISTRATION_ROLES: [&str; 2] = ["farmer", "cooperative"];

/// Trims the texts and refuses anything that is not a sensible registration.
pub fn clean_registration(mut reg: Registration) -> Result<Registration, ApiError> {
    for text in [
        &mut reg.full_name,
        &mut reg.display_name,
        &mut reg.town,
        &mut reg.region,
    ] {
        *text = text.trim().to_string();
    }
    let ok_text =
        |t: &str| (2..=80).contains(&t.chars().count()) && !t.chars().any(char::is_control);
    if !REGISTRATION_ROLES.contains(&reg.kind.as_str()) {
        return Err(ApiError::BadRequest("invalid_kind"));
    }
    if !ok_text(&reg.full_name) || !ok_text(&reg.display_name) || !ok_text(&reg.town) {
        return Err(ApiError::BadRequest("invalid_text"));
    }
    if reg.language != "en" && reg.language != "fr" {
        return Err(ApiError::BadRequest("invalid_language"));
    }
    // Papers belong to a cooperative, and a cooperative must give them.
    match (reg.kind.as_str(), reg.cooperative.take()) {
        ("cooperative", Some(c)) => reg.cooperative = Some(clean_cooperative(c)?),
        ("cooperative", None) => return Err(ApiError::BadRequest("invalid_cooperative")),
        (_, Some(_)) => return Err(ApiError::BadRequest("invalid_cooperative")),
        _ => {}
    }
    Ok(reg)
}

const ROLES: [&str; 4] = ["president", "secretary", "manager", "treasurer"];
const ORG_TYPES: [&str; 4] = ["scoops", "coop_ca", "gic", "union"];

/// The year now, from the clock (good enough to refuse a year in the future).
fn this_year() -> i32 {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.as_secs());
    1970 + i32::try_from(secs / 31_556_952).unwrap_or(0)
}

/// Trims and checks a cooperative's papers.
pub fn clean_cooperative(mut c: CooperativeInput) -> Result<CooperativeInput, ApiError> {
    c.registration_number = c.registration_number.trim().to_string();
    c.head_office = c.head_office.trim().to_string();
    let text = |t: &str, min: usize, max: usize| {
        (min..=max).contains(&t.chars().count()) && !t.chars().any(char::is_control)
    };
    let ok = ROLES.contains(&c.contact_role.as_str())
        && ORG_TYPES.contains(&c.org_type.as_str())
        && text(&c.registration_number, 2, 40)
        && text(&c.head_office, 3, 120)
        && (1900..=this_year()).contains(&c.year_registered)
        && (1..=100_000).contains(&c.members);
    if ok {
        Ok(c)
    } else {
        Err(ApiError::BadRequest("invalid_cooperative"))
    }
}

pub async fn register(
    db: &PgPool,
    store: Option<&Storage>,
    user: AuthUser,
    reg: Registration,
) -> Result<Me, ApiError> {
    check_id(&user)?;
    // The admin role is given by hand in Keycloak; an admin does not become a seller.
    if user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    let reg = clean_registration(reg)?;
    let region = repo::region_id(db, &reg.region)
        .await?
        .ok_or(ApiError::BadRequest("invalid_region"))?;
    match repo::create_seller(db, &user.id, &user.phone, &reg, &region).await? {
        Created::Yes => me(db, store, user).await,
        Created::AlreadyThere => Err(ApiError::Conflict("already_registered")),
    }
}

pub const REVIEW_STATUSES: [&str; 4] = ["pending", "active", "rejected", "suspended"];

pub fn require_admin(user: &AuthUser) -> Result<(), ApiError> {
    if user.has_role("admin") {
        Ok(())
    } else {
        Err(ApiError::Forbidden)
    }
}

pub async fn sellers_for_review(
    db: &PgPool,
    user: &AuthUser,
    status: &str,
) -> Result<Vec<SellerReview>, ApiError> {
    require_admin(user)?;
    if !REVIEW_STATUSES.contains(&status) {
        return Err(ApiError::BadRequest("invalid_status"));
    }
    let mut sellers = repo::list_sellers(db, status).await?;
    let ids: Vec<String> = sellers
        .iter()
        .filter(|s| s.kind == "cooperative")
        .map(|s| s.id.clone())
        .collect();
    let mut papers = repo::cooperatives_of(db, &ids).await?;
    for s in &mut sellers {
        if let Some((details, sent)) = papers.remove(&s.id) {
            s.cooperative = Some(details);
            s.has_certificate = sent;
        }
    }
    Ok(sellers)
}

/// The reason an admin gives: 3 to 300 characters, no control characters.
pub fn clean_reason(r: Reason) -> Result<String, ApiError> {
    let text = r.reason.trim().to_string();
    if (3..=300).contains(&text.chars().count()) && !text.chars().any(char::is_control) {
        Ok(text)
    } else {
        Err(ApiError::BadRequest("invalid_reason"))
    }
}

pub async fn approve(db: &PgPool, user: &AuthUser, id: &str) -> Result<(), ApiError> {
    require_admin(user)?;
    found(repo::review_seller(db, id, true, None), id).await?;
    audit::note(db, user, "seller_approve", "seller", id, None).await;
    Ok(())
}

pub async fn reject(db: &PgPool, user: &AuthUser, id: &str, reason: &str) -> Result<(), ApiError> {
    require_admin(user)?;
    found(repo::review_seller(db, id, false, Some(reason)), id).await?;
    audit::note(db, user, "seller_reject", "seller", id, Some(reason)).await;
    Ok(())
}

pub async fn ask_changes(
    db: &PgPool,
    user: &AuthUser,
    id: &str,
    reason: &str,
) -> Result<(), ApiError> {
    require_admin(user)?;
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    if repo::ask_changes(db, id, reason).await? {
        audit::note(db, user, "seller_changes", "seller", id, Some(reason)).await;
        Ok(())
    } else {
        Err(ApiError::Conflict("not_pending"))
    }
}

async fn found(
    done: impl std::future::Future<Output = Result<bool, sqlx::Error>>,
    id: &str,
) -> Result<(), ApiError> {
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    if done.await? {
        Ok(())
    } else {
        Err(ApiError::NotFound)
    }
}

/// Trims and checks the shop name and the town.
pub fn clean_shop(mut shop: ShopInput) -> Result<ShopInput, ApiError> {
    for text in [&mut shop.display_name, &mut shop.town, &mut shop.region] {
        *text = text.trim().to_string();
    }
    let ok_text =
        |t: &str| (2..=80).contains(&t.chars().count()) && !t.chars().any(char::is_control);
    if !ok_text(&shop.display_name) || !ok_text(&shop.town) {
        return Err(ApiError::BadRequest("invalid_text"));
    }
    Ok(shop)
}

/// An approved seller changes the shop name or the place. A change goes back to the team.
pub async fn edit_shop(
    db: &PgPool,
    store: Option<&Storage>,
    user: AuthUser,
    shop: ShopInput,
) -> Result<Me, ApiError> {
    check_id(&user)?;
    let shop = clean_shop(shop)?;
    let region = repo::region_id(db, &shop.region)
        .await?
        .ok_or(ApiError::BadRequest("invalid_region"))?;
    match repo::edit_shop(db, &user.id, &shop, &region).await? {
        ShopEdit::ToReview | ShopEdit::Unchanged => me(db, store, user).await,
        ShopEdit::NoProfile => Err(ApiError::NotFound),
        ShopEdit::NotApproved => Err(ApiError::Conflict("not_approved")),
    }
}

/// A waiting or rejected seller fixes their own details.
pub async fn edit(
    db: &PgPool,
    store: Option<&Storage>,
    user: AuthUser,
    reg: Registration,
) -> Result<Me, ApiError> {
    check_id(&user)?;
    let reg = clean_registration(reg)?;
    let region = repo::region_id(db, &reg.region)
        .await?
        .ok_or(ApiError::BadRequest("invalid_region"))?;
    match repo::edit_seller(db, &user.id, &reg, &region).await? {
        Edited::Yes => me(db, store, user).await,
        Edited::NoProfile => Err(ApiError::NotFound),
        Edited::Locked => Err(ApiError::Conflict("not_editable")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn reg() -> Registration {
        Registration {
            kind: "farmer".into(),
            full_name: "  Paul Mbarga ".into(),
            display_name: "Green Valley Farm".into(),
            region: " west ".into(),
            town: "Foumbot".into(),
            language: "en".into(),
            cooperative: None,
        }
    }

    fn papers() -> CooperativeInput {
        CooperativeInput {
            contact_role: "president".into(),
            org_type: "scoops".into(),
            registration_number: " SCOOPS-0123 ".into(),
            year_registered: 2015,
            members: 120,
            head_office: " Rue 1.20, Foumbot ".into(),
        }
    }

    #[test]
    fn a_good_registration_is_trimmed() {
        let r = clean_registration(reg()).unwrap();
        assert_eq!(r.full_name, "Paul Mbarga");
        assert_eq!(r.region, "west");
    }

    #[test]
    fn a_cooperative_gives_papers_and_a_farmer_does_not() {
        let mut coop = reg();
        coop.kind = "cooperative".into();
        assert!(clean_registration(coop.clone()).is_err()); // papers missing
        coop.cooperative = Some(papers());
        let ok = clean_registration(coop.clone()).unwrap();
        assert_eq!(ok.cooperative.unwrap().registration_number, "SCOOPS-0123");
        let mut farmer = reg();
        farmer.cooperative = Some(papers());
        assert!(clean_registration(farmer).is_err()); // a farmer has none
    }

    #[test]
    fn bad_papers_are_refused() {
        let cases: Vec<fn(&mut CooperativeInput)> = vec![
            |c| c.contact_role = "chief".into(),
            |c| c.org_type = "company".into(),
            |c| c.registration_number = "x".into(),
            |c| c.head_office = "ab".into(),
            |c| c.year_registered = 1899,
            |c| c.year_registered = 2999,
            |c| c.members = 0,
            |c| c.members = 100_001,
        ];
        for change in cases {
            let mut c = papers();
            change(&mut c);
            assert!(clean_cooperative(c).is_err());
        }
    }

    #[test]
    fn reasons_are_trimmed_and_limited() {
        let ok = |t: &str| clean_reason(Reason { reason: t.into() });
        assert_eq!(ok("  Add your town  ").unwrap(), "Add your town");
        assert!(ok("no").is_err());
        assert!(ok(&"x".repeat(301)).is_err());
        assert!(ok("bad\u{7}text").is_err());
    }

    #[test]
    fn a_shop_change_is_trimmed_and_checked() {
        let ok = clean_shop(ShopInput {
            display_name: "  Green Farm ".into(),
            region: " west ".into(),
            town: " Foumbot ".into(),
        })
        .unwrap();
        assert_eq!(
            (
                ok.display_name.as_str(),
                ok.region.as_str(),
                ok.town.as_str()
            ),
            ("Green Farm", "west", "Foumbot")
        );
        let bad = |name: &str, town: &str| {
            clean_shop(ShopInput {
                display_name: name.into(),
                region: "west".into(),
                town: town.into(),
            })
            .is_err()
        };
        assert!(bad("A", "Foumbot"));
        assert!(bad("Green Farm", " "));
        assert!(bad("Green\nFarm", "Foumbot"));
    }

    #[test]
    fn bad_registrations_are_refused() {
        let cases: [fn(&mut Registration); 5] = [
            |r| r.kind = "admin".into(),
            |r| r.kind = "buyer".into(),
            |r| r.full_name = "A".into(),
            |r| r.display_name = "x".repeat(81),
            |r| r.language = "de".into(),
        ];
        for change in cases {
            let mut r = reg();
            change(&mut r);
            assert!(clean_registration(r).is_err());
        }
    }
}
