//! SQL for a seller's Alerts.

use sqlx::PgPool;

use crate::models::alert::Alert;

use super::{
    listing_space::{limit_of, live_of},
    my_listings::REMINDER_DAYS,
};

/// How long before its end a bundle counts as ending soon.
const SOON: &str = "3 days";

/// What a seller should know about, newest first: contact taps (30 days), listings that need
/// changes (30 days), listings waiting for "still available?", and bundles: running, ending soon
/// (with how many live listings would be paused) and listings paused because one ended.
pub async fn for_seller(db: &PgPool, seller: &str) -> Result<Vec<Alert>, sqlx::Error> {
    sqlx::query_as::<_, Alert>(&format!(
        "SELECT kind, detail, who, title, at::text AS at, until::text AS until, count FROM (
            SELECT 'request' AS kind, c.channel AS detail, b.full_name AS who,
                   l.title_en AS title, c.created_at AS at,
                   NULL::timestamptz AS until, NULL::bigint AS count
              FROM contact_requests c
              JOIN profiles b ON b.id = c.buyer_id
              LEFT JOIN listings l ON l.id = c.listing_id
             WHERE c.seller_id = $1::uuid AND c.created_at > now() - interval '30 days'
            UNION ALL
            SELECT 'update', u.body, '', u.title, u.created_at, NULL, NULL
              FROM team_updates u WHERE u.created_at > now() - interval '30 days'
            UNION ALL
            SELECT 'rejected', '', '', l.title_en, l.updated_at, NULL, NULL
              FROM listings l
             WHERE l.owner_id = $1::uuid AND l.status = 'rejected'
               AND l.updated_at > now() - interval '30 days'
            UNION ALL
            SELECT CASE WHEN l.reminded_at > l.last_confirmed_at THEN 'team_reminder' ELSE 'confirm' END,
                   '', '', l.title_en,
                   COALESCE(l.reminded_at, l.last_confirmed_at + make_interval(days => {REMINDER_DAYS})),
                   NULL, NULL
              FROM listings l
             WHERE l.owner_id = $1::uuid AND l.status = 'active'
               AND l.last_confirmed_at < now() - make_interval(days => {REMINDER_DAYS})
            UNION ALL
            SELECT 'bundle_active', '', '', NULL, b.paid_at, b.ends_at, b.slots
              FROM bundle_purchases b
             WHERE b.seller_id = $1::uuid AND b.status = 'paid'
               AND b.ends_at > now() + interval '{SOON}'
            UNION ALL
            SELECT 'bundle_soon', '', '', NULL,
                   GREATEST(b.paid_at, b.ends_at - interval '{SOON}'), b.ends_at,
                   GREATEST({live} - {limit} + CASE WHEN s.listing_limit_override IS NULL THEN
                       (SELECT sum(e.slots) FROM bundle_purchases e
                         WHERE e.seller_id = b.seller_id AND e.status = 'paid'
                           AND e.ends_at > now() AND e.ends_at <= b.ends_at) ELSE 0 END, 0)
              FROM bundle_purchases b JOIN seller_profiles s ON s.profile_id = b.seller_id
             WHERE b.seller_id = $1::uuid AND b.status = 'paid'
               AND b.ends_at > now() AND b.ends_at <= now() + interval '{SOON}'
            UNION ALL
            SELECT 'bundle_paused', '', '', NULL,
                   (SELECT max(b.end_handled_at) FROM bundle_purchases b WHERE b.seller_id = $1::uuid),
                   NULL, count(*)
              FROM listings l WHERE l.owner_id = $1::uuid AND l.paused_for_space
            HAVING count(*) > 0
         ) a WHERE a.at IS NOT NULL ORDER BY a.at DESC LIMIT 50",
        live = live_of("$1::uuid"),
        limit = limit_of("$1::uuid"),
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
