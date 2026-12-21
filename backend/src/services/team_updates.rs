//! The admin's updates for sellers.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::update::{TeamUpdate, UpdateInput},
    repositories::team_updates as repo,
    services::{audit, listings::is_uuid, profiles::require_admin},
};

fn clean(text: &str, min: usize, max: usize) -> Option<String> {
    let text = text.trim();
    let ok = (min..=max).contains(&text.chars().count())
        && !text.chars().any(|c| c.is_control() && c != '\n');
    ok.then(|| text.to_string())
}

pub async fn list(db: &PgPool, user: &AuthUser) -> Result<Vec<TeamUpdate>, ApiError> {
    require_admin(user)?;
    Ok(repo::recent(db).await?)
}

pub async fn post(db: &PgPool, user: &AuthUser, input: UpdateInput) -> Result<(), ApiError> {
    require_admin(user)?;
    let title = clean(&input.title, 3, 80).ok_or(ApiError::BadRequest("invalid_title"))?;
    let body = clean(&input.body, 3, 500).ok_or(ApiError::BadRequest("invalid_body"))?;
    let id = repo::add(db, &user.id, &title, &body).await?;
    audit::note(db, user, "update_post", "update", &id, None).await;
    Ok(())
}

pub async fn remove(db: &PgPool, user: &AuthUser, id: &str) -> Result<(), ApiError> {
    require_admin(user)?;
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    // The entry is saved first: removing the update would leave the log nothing to name.
    audit::note(db, user, "update_remove", "update", id, None).await;
    match repo::remove(db, id).await? {
        Some(_) => Ok(()),
        None => Err(ApiError::NotFound),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn text_is_trimmed_and_limited() {
        assert_eq!(
            clean("  Market day  ", 3, 80).as_deref(),
            Some("Market day")
        );
        assert!(clean("ab", 3, 80).is_none());
        assert!(clean(&"x".repeat(81), 3, 80).is_none());
        assert!(clean("bad\u{7}text", 3, 80).is_none());
        assert_eq!(clean("one\ntwo", 3, 80).as_deref(), Some("one\ntwo"));
    }
}
