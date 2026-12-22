//! SQL for the platform rules (one row) and the bundle packs.

use sqlx::PgPool;

use crate::models::{bundle::Pack, rules::Rules};

pub async fn get(db: &PgPool) -> Result<Rules, sqlx::Error> {
    sqlx::query_as::<_, Rules>(
        "SELECT free_listings, reminder_days, bundle_days FROM platform_rules",
    )
    .fetch_one(db)
    .await
}

/// The bundle packs, smallest first.
pub async fn packs(db: &PgPool) -> Result<Vec<Pack>, sqlx::Error> {
    sqlx::query_as::<_, Pack>("SELECT slots, price FROM bundle_packs ORDER BY position")
        .fetch_all(db)
        .await
}

/// Saves the numbers and the packs together, and returns the row's id for the activity log.
pub async fn save(db: &PgPool, rules: Rules, packs: &[Pack]) -> Result<String, sqlx::Error> {
    let mut tx = db.begin().await?;
    let id = sqlx::query_scalar(
        "UPDATE platform_rules SET free_listings = $1, reminder_days = $2, bundle_days = $3,
                updated_at = now()
         RETURNING id::text",
    )
    .bind(rules.free_listings)
    .bind(rules.reminder_days)
    .bind(rules.bundle_days)
    .fetch_one(&mut *tx)
    .await?;
    for (position, pack) in (1i16..).zip(packs) {
        sqlx::query("UPDATE bundle_packs SET slots = $2, price = $3 WHERE position = $1")
            .bind(position)
            .bind(pack.slots)
            .bind(pack.price)
            .execute(&mut *tx)
            .await?;
    }
    tx.commit().await?;
    Ok(id)
}
