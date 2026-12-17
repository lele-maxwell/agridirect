//! SQL for the background job that hides live listings nobody has confirmed.

use sqlx::PgPool;

use super::my_listings::HIDE_DAYS;

/// Any number: all API copies use the same one, so only one runs the job at a time.
const LOCK: i64 = 7_300_001;

/// Live listings whose date has passed, or that nobody confirmed for `HIDE_DAYS`, become
/// `expired` (hidden; the seller can renew them). Returns how many, or None when another API copy
/// is running the job right now. The transaction lock is released when the transaction ends.
pub async fn expire_stale(db: &PgPool) -> Result<Option<u64>, sqlx::Error> {
    let mut tx = db.begin().await?;
    let got: bool = sqlx::query_scalar("SELECT pg_try_advisory_xact_lock($1)")
        .bind(LOCK)
        .fetch_one(&mut *tx)
        .await?;
    if !got {
        return Ok(None);
    }
    let rows = sqlx::query(&format!(
        "UPDATE listings SET status = 'expired', updated_at = now()
         WHERE status = 'active' AND NOT is_demo
           AND (available_until < current_date
                OR last_confirmed_at < now() - make_interval(days => {HIDE_DAYS}))"
    ))
    .execute(&mut *tx)
    .await?
    .rows_affected();
    tx.commit().await?;
    Ok(Some(rows))
}
