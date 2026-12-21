//! SQL for the activity log (`audit_logs`).

use sqlx::{PgExecutor, PgPool};

use crate::models::admin::Activity;

/// Writes one entry. Pass a transaction to save it together with the change it describes. The
/// name of the thing acted on is looked up here and copied into the entry.
pub async fn record<'e>(
    db: impl PgExecutor<'e>,
    actor_id: &str,
    actor_phone: &str,
    action: &str,
    entity_type: &str,
    entity_id: &str,
    detail: Option<&str>,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO audit_logs (actor_id, actor_phone, action, entity_type, entity_id, entity_name, detail)
         VALUES ($1::uuid, $2, $3, $4, $5::uuid,
                 CASE $4 WHEN 'listing'
                      THEN (SELECT title_en FROM listings WHERE id = $5::uuid)
                      WHEN 'category' THEN (SELECT name_en FROM produce_categories WHERE id = $5::uuid)
                      WHEN 'rules' THEN 'Platform rules'
                      WHEN 'update' THEN (SELECT title FROM team_updates WHERE id = $5::uuid)
                      WHEN 'price' THEN (SELECT name_en FROM produce_categories WHERE id = $5::uuid)
                      WHEN 'region' THEN (SELECT name_en FROM regions WHERE id = $5::uuid)
                      ELSE (SELECT COALESCE(s.display_name, p.full_name) FROM profiles p
                            LEFT JOIN seller_profiles s ON s.profile_id = p.id
                            WHERE p.id = $5::uuid) END,
                 $6)",
    )
    .bind(actor_id)
    .bind(actor_phone)
    .bind(action)
    .bind(entity_type)
    .bind(entity_id)
    .bind(detail)
    .execute(db)
    .await?;
    Ok(())
}

/// The newest entries first.
pub async fn recent(db: &PgPool, limit: i64) -> Result<Vec<Activity>, sqlx::Error> {
    sqlx::query_as::<_, Activity>(
        "SELECT id::text AS id, actor_phone, action, entity_type, entity_id::text AS entity_id,
                entity_name, detail, created_at::text AS created_at
         FROM audit_logs ORDER BY created_at DESC LIMIT $1",
    )
    .bind(limit)
    .fetch_all(db)
    .await
}
