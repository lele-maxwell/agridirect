//! SQL for the categories and regions lists.

use sqlx::PgPool;

use crate::models::catalog::CatalogRow;

pub async fn categories(db: &PgPool) -> Result<Vec<CatalogRow>, sqlx::Error> {
    sqlx::query_as::<_, CatalogRow>(
        "SELECT c.slug, c.name_en, c.name_fr, c.active,
                (SELECT count(*) FROM listings l WHERE l.category_id = c.id)::int8 AS used
         FROM produce_categories c ORDER BY c.sort_order, c.created_at, c.name_en",
    )
    .fetch_all(db)
    .await
}

pub async fn regions(db: &PgPool) -> Result<Vec<CatalogRow>, sqlx::Error> {
    sqlx::query_as::<_, CatalogRow>(
        "SELECT r.slug, r.name_en, r.name_fr, r.active,
                (SELECT count(*) FROM profiles p WHERE p.region_id = r.id)::int8 AS used
         FROM regions r ORDER BY r.sort_order, r.name_en",
    )
    .fetch_all(db)
    .await
}

/// Turns a category or region on or off. `table` is one of two fixed names, never from the request.
/// Refuses to turn off the last one that is on. False if there is no such slug.
pub enum Toggled {
    /// Done; carries the row's id for the activity log.
    Yes(String),
    NotFound,
    LastOne,
}

pub async fn set_active(
    db: &PgPool,
    table: &'static str,
    slug: &str,
    active: bool,
) -> Result<Toggled, sqlx::Error> {
    let mut tx = db.begin().await?;
    // Lock the rows so two switches at once cannot both turn off the last two.
    let rows: Vec<(String, String, bool)> = sqlx::query_as(&format!(
        "SELECT slug, id::text, active FROM {table} FOR UPDATE"
    ))
    .fetch_all(&mut *tx)
    .await?;
    let Some((_, id, was)) = rows.iter().find(|(s, _, _)| s == slug) else {
        return Ok(Toggled::NotFound);
    };
    let others_on = rows.iter().filter(|(s, _, a)| s != slug && *a).count();
    if !active && *was && others_on == 0 {
        return Ok(Toggled::LastOne);
    }
    sqlx::query(&format!(
        "UPDATE {table} SET active = $2, updated_at = now() WHERE slug = $1"
    ))
    .bind(slug)
    .bind(active)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(Toggled::Yes(id.clone()))
}

/// Adds a category at the end of the list and returns its id; None if the slug is already taken.
pub async fn add_category(
    db: &PgPool,
    slug: &str,
    name_en: &str,
    name_fr: &str,
) -> Result<Option<String>, sqlx::Error> {
    sqlx::query_scalar(
        "INSERT INTO produce_categories (slug, name_en, name_fr, sort_order)
         SELECT $1, $2, $3, COALESCE(max(sort_order), 0) + 1 FROM produce_categories
         ON CONFLICT (slug) DO NOTHING
         RETURNING id::text",
    )
    .bind(slug)
    .bind(name_en)
    .bind(name_fr)
    .fetch_optional(db)
    .await
}
