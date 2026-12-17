//! Rules for the admin's users list, suspending and blocking, and the activity log.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::{
        admin::{Activity, AdminUser},
        profile::Reason,
    },
    repositories::{
        admin_users::{self as repo, Changed},
        audit,
    },
    services::{listings::is_uuid, profiles::clean_reason},
};

const KINDS: [&str; 7] = [
    "all",
    "farmer",
    "cooperative",
    "buyer",
    "pending",
    "suspended",
    "",
];

fn require_admin(user: &AuthUser) -> Result<(), ApiError> {
    if user.has_role("admin") {
        Ok(())
    } else {
        Err(ApiError::Forbidden)
    }
}

/// A search text: trimmed, short, no control characters.
pub fn clean_search(q: Option<&str>) -> Result<String, ApiError> {
    let q = q.unwrap_or("").trim().to_string();
    if q.chars().count() > 60 || q.chars().any(char::is_control) {
        return Err(ApiError::BadRequest("invalid_search"));
    }
    Ok(q)
}

pub async fn users(
    db: &PgPool,
    user: &AuthUser,
    kind: Option<&str>,
    q: Option<&str>,
) -> Result<Vec<AdminUser>, ApiError> {
    require_admin(user)?;
    let kind = kind.unwrap_or("all");
    if !KINDS.contains(&kind) {
        return Err(ApiError::BadRequest("invalid_kind"));
    }
    Ok(repo::list(db, kind, &clean_search(q)?).await?)
}

pub async fn suspend(
    db: &PgPool,
    user: &AuthUser,
    id: &str,
    reason: Reason,
) -> Result<(), ApiError> {
    require_admin(user)?;
    let reason = clean_reason(reason)?;
    change(db, user, id, true, Some(&reason)).await
}

pub async fn reactivate(db: &PgPool, user: &AuthUser, id: &str) -> Result<(), ApiError> {
    require_admin(user)?;
    change(db, user, id, false, None).await
}

async fn change(
    db: &PgPool,
    user: &AuthUser,
    id: &str,
    suspend: bool,
    reason: Option<&str>,
) -> Result<(), ApiError> {
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    match repo::set_suspended(db, (&user.id, &user.phone), id, suspend, reason).await? {
        Changed::Yes => Ok(()),
        Changed::NotFound => Err(ApiError::NotFound),
        Changed::WrongState => Err(ApiError::Conflict("not_allowed_now")),
    }
}

pub async fn activity(db: &PgPool, user: &AuthUser) -> Result<Vec<Activity>, ApiError> {
    require_admin(user)?;
    Ok(audit::recent(db, 100).await?)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn searches_are_trimmed_and_limited() {
        assert_eq!(clean_search(Some("  Paul ")).unwrap(), "Paul");
        assert_eq!(clean_search(None).unwrap(), "");
        assert!(clean_search(Some(&"x".repeat(61))).is_err());
        assert!(clean_search(Some("a\u{7}b")).is_err());
    }
}
