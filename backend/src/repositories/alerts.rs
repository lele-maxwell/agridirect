//! SQL for a seller's Alerts.

use sqlx::PgPool;

use crate::models::alert::Alert;

use super::my_listings::REMINDER_DAYS;

/// What a seller should know about, newest first: contact taps (30 days), listings that need
/// changes (30 days) and listings waiting for "still available?".
pub async fn for_seller(db: &PgPool, seller: &str) -> Result<Vec<Alert>, sqlx::Error> {
    sqlx::query_as::<_, Alert>(&format!(
        "SELECT kind, detail, who, title, at::text AS at FROM (
            SELECT 'request' AS kind, c.channel AS detail, b.full_name AS who,
                   l.title_en AS title, c.created_at AS at
              FROM contact_requests c
              JOIN profiles b ON b.id = c.buyer_id
              LEFT JOIN listings l ON l.id = c.listing_id
             WHERE c.seller_id = $1::uuid AND c.created_at > now() - interval '30 days'
            UNION ALL
            SELECT 'update', u.body, '', u.title, u.created_at
              FROM team_updates u WHERE u.created_at > now() - interval '30 days'
            UNION ALL
            SELECT 'rejected', '', '', l.title_en, l.updated_at
              FROM listings l
             WHERE l.owner_id = $1::uuid AND l.status = 'rejected'
               AND l.updated_at > now() - interval '30 days'
            UNION ALL
            SELECT CASE WHEN l.reminded_at > l.last_confirmed_at THEN 'team_reminder' ELSE 'confirm' END,
                   '', '', l.title_en,
                   COALESCE(l.reminded_at, l.last_confirmed_at + make_interval(days => {REMINDER_DAYS}))
              FROM listings l
             WHERE l.owner_id = $1::uuid AND l.status = 'active'
               AND l.last_confirmed_at < now() - make_interval(days => {REMINDER_DAYS})
         ) a ORDER BY a.at DESC LIMIT 50"
    ))
    .bind(seller)
    .fetch_all(db)
    .await
}

pub async fn seen_at(db: &PgPool, seller: &str) -> Result<Option<String>, sqlx::Error> {
    sqlx::query_scalar("SELECT alerts_seen_at::text FROM profiles WHERE id = $1::uuid")
        .bind(seller)
        .fetch_optional(db)
        .await
        .map(Option::flatten)
}

pub async fn mark_seen(db: &PgPool, seller: &str) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE profiles SET alerts_seen_at = now() WHERE id = $1::uuid")
        .bind(seller)
        .execute(db)
        .await?;
    Ok(())
}
