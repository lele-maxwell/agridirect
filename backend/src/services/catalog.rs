//! The lists of produce categories and pilot regions, and the admin's changes to them.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::catalog::{AdminCatalog, Catalog, NewCategory},
    repositories::catalog::{self as repo, Toggled},
    services::audit,
};

fn require_admin(user: &AuthUser) -> Result<(), ApiError> {
    if user.has_role("admin") {
        Ok(())
    } else {
        Err(ApiError::Forbidden)
    }
}

/// What the app shows: only the categories and regions that are on.
pub async fn public(db: &PgPool) -> Result<Catalog, ApiError> {
    let on = |rows: Vec<crate::models::catalog::CatalogRow>| {
        rows.into_iter()
            .filter(|r| r.active)
            .map(Into::into)
            .collect()
    };
    Ok(Catalog {
        categories: on(repo::categories(db).await?),
        regions: on(repo::regions(db).await?),
    })
}

pub async fn for_admin(db: &PgPool, user: &AuthUser) -> Result<AdminCatalog, ApiError> {
    require_admin(user)?;
    Ok(AdminCatalog {
        categories: repo::categories(db)
            .await?
            .into_iter()
            .map(Into::into)
            .collect(),
        regions: repo::regions(db)
            .await?
            .into_iter()
            .map(Into::into)
            .collect(),
    })
}

/// A short, safe name: 2 to 40 characters, no control characters.
pub fn clean_name(name: &str) -> Option<String> {
    let name = name.trim();
    let ok = (2..=40).contains(&name.chars().count()) && !name.chars().any(char::is_control);
    ok.then(|| name.to_string())
}

/// "Palm oil" becomes "palm-oil": lower-case ASCII letters and digits joined by single dashes.
pub fn slug_of(name: &str) -> String {
    let mut slug = String::new();
    for c in name.chars() {
        if c.is_ascii_alphanumeric() {
            slug.push(c.to_ascii_lowercase());
        } else if !slug.is_empty() && !slug.ends_with('-') {
            slug.push('-');
        }
    }
    slug.trim_end_matches('-').to_string()
}

pub async fn add_category(
    db: &PgPool,
    user: &AuthUser,
    input: NewCategory,
) -> Result<(), ApiError> {
    require_admin(user)?;
    add_category_named(db, user, &input.name_en).await?;
    Ok(())
}

/// Adds a category from an English name (French starts the same) and returns its slug.
pub async fn add_category_named(
    db: &PgPool,
    user: &AuthUser,
    name: &str,
) -> Result<String, ApiError> {
    require_admin(user)?;
    let en = clean_name(name).ok_or(ApiError::BadRequest("invalid_name"))?;
    let slug = slug_of(&en);
    if slug.is_empty() {
        return Err(ApiError::BadRequest("invalid_name"));
    }
    let Some(id) = repo::add_category(db, &slug, &en, &en).await? else {
        return Err(ApiError::Conflict("already_exists"));
    };
    audit::note(db, user, "category_add", "category", &id, None).await;
    Ok(slug)
}

async fn toggle(
    db: &PgPool,
    user: &AuthUser,
    table: &'static str,
    kind: &str,
    slug: &str,
    active: bool,
) -> Result<(), ApiError> {
    require_admin(user)?;
    match repo::set_active(db, table, slug, active).await? {
        Toggled::Yes(id) => {
            let action = format!("{kind}_{}", if active { "on" } else { "off" });
            audit::note(db, user, &action, kind, &id, None).await;
            Ok(())
        }
        Toggled::NotFound => Err(ApiError::NotFound),
        Toggled::LastOne => Err(ApiError::Conflict("keep_one")),
    }
}

pub async fn set_category(
    db: &PgPool,
    user: &AuthUser,
    slug: &str,
    active: bool,
) -> Result<(), ApiError> {
    toggle(db, user, "produce_categories", "category", slug, active).await
}

pub async fn set_region(
    db: &PgPool,
    user: &AuthUser,
    slug: &str,
    active: bool,
) -> Result<(), ApiError> {
    toggle(db, user, "regions", "region", slug, active).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_name_becomes_a_slug() {
        assert_eq!(slug_of("Palm oil"), "palm-oil");
        assert_eq!(slug_of("  Cassava & yams! "), "cassava-yams");
        assert_eq!(slug_of("Huile de palme"), "huile-de-palme");
        assert_eq!(slug_of("???"), "");
    }

    #[test]
    fn names_are_trimmed_and_limited() {
        assert_eq!(clean_name("  Palm oil ").as_deref(), Some("Palm oil"));
        assert!(clean_name("A").is_none());
        assert!(clean_name(&"x".repeat(41)).is_none());
        assert!(clean_name("Bad\nname").is_none());
    }
}
