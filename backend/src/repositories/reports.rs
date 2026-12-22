//! SQL for buyer reports of listings.

use sqlx::PgPool;

use crate::models::report::AdminReport;

use super::audit;

/// Reports one person may send in a day.
pub const DAILY_LIMIT: i64 = 10;

pub async fn recent_count(db: &PgPool, reporter: &str) -> Result<i64, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT count(*) FROM reports
         WHERE reporter_id = $1::uuid AND created_at > now() - interval '1 day'",
    )
    .bind(reporter)
    .fetch_one(db)
    .await
}

/// Saves a report. False when this person already reported this listing.
pub async fn add(
    db: &PgPool,
    reporter: &str,
    listing: &str,
    reason: &str,
) -> Result<bool, sqlx::Error> {
    let n = sqlx::query(
        "INSERT INTO reports (reporter_id, listing_id, reason)
         VALUES ($1::uuid, $2::uuid, $3) ON CONFLICT DO NOTHING",
    )
    .bind(reporter)
    .bind(listing)
    .bind(reason)
    .execute(db)
    .await?
    .rows_affected();
    Ok(n == 1)
}

/// One row per listing and outcome. `open` picks the open ones, otherwise the handled ones.
pub async fn list(db: &PgPool, open: bool) -> Result<Vec<AdminReport>, sqlx::Error> {
    let filter = if open {
        "r.status = 'open'"
    } else {
        "r.status <> 'open'"
    };
    sqlx::query_as::<_, AdminReport>(&format!(
        "SELECT l.id::text AS listing_id, l.title_en AS title, l.status AS listing_status,
                s.profile_id::text AS seller_id, s.display_name AS seller_name,
                p.account_status AS seller_status,
                count(*) AS count,
                array_agg(r.reason ORDER BY r.created_at DESC) AS reasons,
                array_agg(b.full_name ORDER BY r.created_at DESC) AS reporters,
                r.status AS status, max(r.created_at)::text AS last_at
         FROM reports r
         JOIN listings l ON l.id = r.listing_id
         JOIN seller_profiles s ON s.profile_id = l.owner_id
         JOIN profiles p ON p.id = s.profile_id
         JOIN profiles b ON b.id = r.reporter_id
         WHERE {filter}
         GROUP BY l.id, l.title_en, l.status, s.profile_id, s.display_name, p.account_status, r.status
         ORDER BY max(r.created_at) DESC
         LIMIT 200"
    ))
    .fetch_all(db)
    .await
}

pub enum Outcome {
    Done,
    /// No open reports for this listing.
    NoneOpen,
}

/// Closes the open reports of a listing with an outcome. For `listing_hidden` the listing also
/// leaves the public pages (it goes back to "not approved"); the seller may fix and resend it.
/// The activity entry is saved in the same transaction.
pub async fn close(
    db: &PgPool,
    admin: (&str, &str),
    listing: &str,
    status: &str,
    action: Option<&str>,
) -> Result<Outcome, sqlx::Error> {
    let mut tx = db.begin().await?;
    let n = sqlx::query(
        "UPDATE reports SET status = $2, handled_by = $3::uuid, handled_at = now()
         WHERE listing_id = $1::uuid AND status = 'open'",
    )
    .bind(listing)
    .bind(status)
    .bind(admin.0)
    .execute(&mut *tx)
    .await?
    .rows_affected();
    if n == 0 {
        return Ok(Outcome::NoneOpen);
    }
    if status == "listing_hidden" {
        sqlx::query(
            "UPDATE listings SET status = 'rejected', paused_for_space = false, updated_at = now()
             WHERE id = $1::uuid AND status IN ('active', 'paused', 'pending_review')",
        )
        .bind(listing)
        .execute(&mut *tx)
        .await?;
    }
    if let Some(action) = action {
        audit::record(&mut *tx, admin.0, admin.1, action, "listing", listing, None).await?;
    }
    tx.commit().await?;
    Ok(Outcome::Done)
}

/// The seller of a listing and the seller's account status, if the listing exists.
pub async fn seller_of(
    db: &PgPool,
    listing: &str,
) -> Result<Option<(String, String)>, sqlx::Error> {
    sqlx::query_as(
        "SELECT l.owner_id::text, p.account_status FROM listings l
         JOIN profiles p ON p.id = l.owner_id WHERE l.id = $1::uuid",
    )
    .bind(listing)
    .fetch_optional(db)
    .await
}
