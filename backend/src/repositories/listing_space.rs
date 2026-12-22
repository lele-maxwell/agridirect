//! SQL for a seller's listing limit, and for pausing and bringing back listings when it changes.

use sqlx::{PgConnection, PgPool};

use super::my_listings::REMINDER_DAYS;

/// SQL for a seller's limit now: the team's own number for them, else the free listings plus the
/// spaces of every bundle still running. `owner` is an SQL expression, never a person's input.
pub fn limit_of(owner: &str) -> String {
    format!(
        "(SELECT COALESCE(s.listing_limit_override,
                 (SELECT free_listings FROM platform_rules)
                 + COALESCE((SELECT sum(b.slots) FROM bundle_purchases b
                             WHERE b.seller_id = s.profile_id AND b.status = 'paid'
                               AND b.ends_at > now()), 0))::int
          FROM seller_profiles s WHERE s.profile_id = {owner})"
    )
}

/// SQL for how many of a seller's listings buyers can see.
pub fn live_of(owner: &str) -> String {
    format!("(SELECT count(*) FROM listings x WHERE x.owner_id = {owner} AND x.status = 'active')")
}

pub async fn limit(db: &PgPool, owner: &str) -> Result<i32, sqlx::Error> {
    sqlx::query_scalar(&format!("SELECT {}", limit_of("$1::uuid")))
        .bind(owner)
        .fetch_one(db)
        .await
}

/// Can one more listing of this seller go live?
pub async fn has_room(db: &PgPool, owner: &str) -> Result<bool, sqlx::Error> {
    sqlx::query_scalar(&format!(
        "SELECT {} < {}",
        live_of("$1::uuid"),
        limit_of("$1::uuid")
    ))
    .bind(owner)
    .fetch_one(db)
    .await
}

/// Locks the seller until the transaction ends, so two changes cannot both take the last place.
pub async fn lock(tx: &mut PgConnection, owner: &str) -> Result<(), sqlx::Error> {
    sqlx::query("SELECT 1 FROM seller_profiles WHERE profile_id = $1::uuid FOR UPDATE")
        .bind(owner)
        .execute(tx)
        .await
        .map(|_| ())
}

/// Brings back listings paused for space, oldest first, as far as the limit allows. One nobody
/// confirmed for long asks "still available?" at once instead of expiring at once.
pub async fn bring_back(tx: &mut PgConnection, owner: &str) -> Result<u64, sqlx::Error> {
    sqlx::query(&format!(
        "UPDATE listings SET status = 'active', paused_for_space = false,
                last_confirmed_at = GREATEST(last_confirmed_at,
                                             now() - make_interval(days => {REMINDER_DAYS}))
         WHERE id IN (SELECT id FROM listings
                      WHERE owner_id = $1::uuid AND paused_for_space
                        AND available_until >= current_date
                      ORDER BY created_at, id
                      LIMIT GREATEST({} - {}, 0))",
        limit_of("$1::uuid"),
        live_of("$1::uuid")
    ))
    .bind(owner)
    .execute(tx)
    .await
    .map(|r| r.rows_affected())
}

/// Sellers with a bundle that ended and was not dealt with yet.
pub async fn sellers_with_ended_bundles(db: &PgPool) -> Result<Vec<String>, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT DISTINCT seller_id::text FROM bundle_purchases
         WHERE status = 'paid' AND end_handled_at IS NULL AND ends_at <= now() LIMIT 200",
    )
    .fetch_all(db)
    .await
}

/// Deals with a seller's ended bundles: the newest live listings above the limit are paused.
/// Returns how many. A second call (or a second API copy) finds nothing left to do.
pub async fn handle_ended(db: &PgPool, owner: &str) -> Result<u64, sqlx::Error> {
    let mut tx = db.begin().await?;
    lock(&mut tx, owner).await?;
    let ended = sqlx::query(
        "UPDATE bundle_purchases SET end_handled_at = now()
         WHERE seller_id = $1::uuid AND status = 'paid' AND end_handled_at IS NULL
           AND ends_at <= now()",
    )
    .bind(owner)
    .execute(&mut *tx)
    .await?
    .rows_affected();
    if ended == 0 {
        return Ok(0);
    }
    let paused = sqlx::query(&format!(
        "UPDATE listings SET status = 'paused', paused_for_space = true
         WHERE id IN (SELECT id FROM listings
                      WHERE owner_id = $1::uuid AND status = 'active'
                      ORDER BY created_at, id OFFSET {})",
        limit_of("$1::uuid")
    ))
    .bind(owner)
    .execute(&mut *tx)
    .await?
    .rows_affected();
    tx.commit().await?;
    Ok(paused)
}
