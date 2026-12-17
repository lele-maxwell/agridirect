//! Buyer contact requests: check, log, and only then give out the seller's number.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::contact::{AdminRequest, ContactInput, ContactReply, SellerRequest},
    repositories::contacts as repo,
    services::listings::is_uuid,
};

/// Contact requests one buyer may make in an hour.
pub const HOURLY_LIMIT: i64 = 30;

fn check_id(user: &AuthUser) -> Result<(), ApiError> {
    if is_uuid(&user.id) {
        Ok(())
    } else {
        Err(ApiError::Unauthorized)
    }
}

pub fn clean_name(name: &str) -> Option<String> {
    let name = name.trim();
    let ok = (2..=80).contains(&name.chars().count()) && !name.chars().any(char::is_control);
    ok.then(|| name.to_string())
}

pub async fn request(
    db: &PgPool,
    user: &AuthUser,
    input: ContactInput,
) -> Result<ContactReply, ApiError> {
    check_id(user)?;
    if user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    if input.channel != "call" && input.channel != "whatsapp" {
        return Err(ApiError::BadRequest("invalid_channel"));
    }
    let target = match (input.listing_id.as_deref(), input.seller_id.as_deref()) {
        (Some(l), _) if is_uuid(l) => repo::contactable(db, l).await?,
        (None, Some(s)) if is_uuid(s) => repo::contactable_seller(db, s).await?,
        (None, None) => return Err(ApiError::BadRequest("invalid_body")),
        _ => None,
    }
    .ok_or(ApiError::NotFound)?;
    if target.seller_id == user.id {
        return Err(ApiError::BadRequest("own_listing"));
    }

    // The profile: the first request makes a buyer profile from the name.
    let buyer_name = match repo::buyer(db, &user.id).await? {
        Some((_, status)) if status == "suspended" => return Err(ApiError::Forbidden),
        Some((name, _)) => name,
        None => {
            let name = input
                .buyer_name
                .as_deref()
                .and_then(clean_name)
                .ok_or(ApiError::BadRequest("name_needed"))?;
            if !repo::create_buyer(db, &user.id, &user.phone, &name, "en").await? {
                // The phone already belongs to another profile: refuse rather than mix people up.
                return Err(ApiError::Conflict("phone_in_use"));
            }
            name
        }
    };

    if repo::recent_count(db, &user.id).await? >= HOURLY_LIMIT {
        return Err(ApiError::Conflict("too_many_requests"));
    }
    let id = repo::log(
        db,
        &user.id,
        &target.seller_id,
        input.listing_id.as_deref(),
        &input.channel,
    )
    .await?;
    Ok(ContactReply {
        id,
        channel: input.channel,
        seller_name: target.seller_name,
        seller_phone: target.seller_phone,
        buyer_name,
    })
}

pub async fn for_seller(db: &PgPool, user: &AuthUser) -> Result<Vec<SellerRequest>, ApiError> {
    check_id(user)?;
    Ok(repo::for_seller(db, &user.id).await?)
}

pub async fn for_admin(db: &PgPool, user: &AuthUser) -> Result<Vec<AdminRequest>, ApiError> {
    if !user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    Ok(repo::for_admin(db).await?)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_are_trimmed_and_checked() {
        assert_eq!(clean_name("  Aïcha N. ").as_deref(), Some("Aïcha N."));
        assert!(clean_name("A").is_none());
        assert!(clean_name(&"x".repeat(81)).is_none());
        assert!(clean_name("bad\nname").is_none());
    }
}
