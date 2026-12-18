//! SQL for the admin's list of stale listings and the Remind button.

use sqlx::PgPool;

use crate::models::admin::StaleListing;

use super::{audit, my_listings::REMINDER_DAYS};

/// Hours before the same listing can be reminded again.
const AGAIN_AFTER_HOURS: i32 = 24;

/// The same set the overview counts: live (active, date not passed, seller active), not a demo,
/// and not confirmed for the reminder period.
fn stale_where() -> String {
    format!(
        "l.status = 'active' AND l.available_until >= current_date
         AND p.account_status = 'active' AND NOT s.is_demo AND NOT l.is_demo
         AND l.last_confirmed_at < now() - make_interval(days => {REMINDER_DAYS})"
    )
}

pub async fn list(db: &PgPool) -> Result<Vec<StaleListing>, sqlx::Error> {
    sqlx::query_as::<_, StaleListing>(&format!(
        "SELECT l.id::text AS id, l.title_en AS title, s.profile_id::text AS seller_id,
                s.display_name AS seller_name, l.available_until::text AS available_until,
                (current_date - l.last_confirmed_at::date)::int4 AS days_since_confirmed,
                CASE WHEN l.reminded_at > l.last_confirmed_at
                     THEN (current_date - l.reminded_at::date)::int4 END AS reminded_days_ago
         FROM listings l
         JOIN seller_profiles s ON s.profile_id = l.owner_id
         JOIN profiles p ON p.id = l.owner_id
         WHERE {}
         ORDER BY l.last_confirmed_at, l.id
         LIMIT 200",
        stale_where()
    ))
    .fetch_all(db)
    .await
}

pub enum Reminded {
    Yes,
    /// Not a stale live listing.
    NotFound,
    /// Reminded within the last day.
    TooSoon,
}

/// Marks the listing as reminded and writes the activity entry in the same transaction.
pub async fn remind(
    db: &PgPool,
    admin: (&str, &str),
    listing: &str,
) -> Result<Reminded, sqlx::Error> {
    let mut tx = db.begin().await?;
    let found: Option<bool> = sqlx::query_scalar(&format!(
        "SELECT COALESCE(l.reminded_at > now() - make_interval(hours => {AGAIN_AFTER_HOURS})
                         AND l.reminded_at > l.last_confirmed_at, false)
         FROM listings l
         JOIN seller_profiles s ON s.profile_id = l.owner_id
         JOIN profiles p ON p.id = l.owner_id
         WHERE l.id = $1::uuid AND {} FOR UPDATE OF l",
        stale_where()
    ))
    .bind(listing)
    .fetch_optional(&mut *tx)
    .await?;
    match found {
        None => return Ok(Reminded::NotFound),
        Some(true) => return Ok(Reminded::TooSoon),
        Some(false) => {}
    }
    sqlx::query("UPDATE listings SET reminded_at = now() WHERE id = $1::uuid")
        .bind(listing)
        .execute(&mut *tx)
        .await?;
    audit::record(
        &mut *tx,
        admin.0,
        admin.1,
        "listing_remind",
        "listing",
        listing,
        None,
    )
    .await?;
    tx.commit().await?;
    Ok(Reminded::Yes)
}
