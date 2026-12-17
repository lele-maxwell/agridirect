//! Rules about people: who they are and what they may do.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::profile::{Me, Registration, SellerReview},
    repositories::profiles::{self as repo, Created},
    services::listings::is_uuid,
};

fn check_id(user: &AuthUser) -> Result<(), ApiError> {
    // The id comes from a checked token, but a wrong shape must not become a database error.
    if is_uuid(&user.id) {
        Ok(())
    } else {
        Err(ApiError::Unauthorized)
    }
}

pub async fn me(db: &PgPool, user: AuthUser) -> Result<Me, ApiError> {
    check_id(&user)?;
    let profile = repo::find_profile(db, &user.id).await?;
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
    Ok(reg)
}

pub async fn register(db: &PgPool, user: AuthUser, reg: Registration) -> Result<Me, ApiError> {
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
        Created::Yes => me(db, user).await,
        Created::AlreadyThere => Err(ApiError::Conflict("already_registered")),
    }
}

pub const REVIEW_STATUSES: [&str; 4] = ["pending", "active", "rejected", "suspended"];

fn require_admin(user: &AuthUser) -> Result<(), ApiError> {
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
    Ok(repo::list_sellers(db, status).await?)
}

pub async fn review(db: &PgPool, user: &AuthUser, id: &str, approve: bool) -> Result<(), ApiError> {
    require_admin(user)?;
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    if repo::review_seller(db, id, approve).await? {
        Ok(())
    } else {
        Err(ApiError::NotFound)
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
        }
    }

    #[test]
    fn a_good_registration_is_trimmed() {
        let r = clean_registration(reg()).unwrap();
        assert_eq!(r.full_name, "Paul Mbarga");
        assert_eq!(r.region, "west");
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
