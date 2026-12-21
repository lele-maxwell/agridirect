//! SQL for the platform rules (one row).

use sqlx::PgPool;

use crate::models::rules::Rules;

pub async fn get(db: &PgPool) -> Result<Rules, sqlx::Error> {
    sqlx::query_as::<_, Rules>("SELECT free_listings, reminder_days FROM platform_rules")
        .fetch_one(db)
        .await
}

/// Saves both numbers and returns the row's id for the activity log.
pub async fn save(db: &PgPool, rules: Rules) -> Result<String, sqlx::Error> {
    sqlx::query_scalar(
        "UPDATE platform_rules SET free_listings = $1, reminder_days = $2, updated_at = now()
         RETURNING id::text",
    )
    .bind(rules.free_listings)
    .bind(rules.reminder_days)
    .fetch_one(db)
    .await
}
