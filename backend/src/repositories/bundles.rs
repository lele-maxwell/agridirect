//! SQL for bundle purchases and payment events.

use sqlx::PgPool;

use crate::models::bundle::{AdminPurchase, Purchase, PurchaseRow};

use super::listing_space;

const PURCHASE: &str =
    "id::text AS id, status, slots, days, amount, created_at::text AS created_at,
                        ends_at::text AS ends_at";

/// Starts a purchase. None when the seller already has one waiting (the unique index says so).
pub async fn insert(
    db: &PgPool,
    seller: &str,
    channel: &str,
    amount: i32,
    slots: i32,
    days: i32,
    last3: &str,
) -> Result<Option<String>, sqlx::Error> {
    sqlx::query_scalar(
        "INSERT INTO bundle_purchases (seller_id, reference, channel, amount, slots, days, phone_last3)
         VALUES ($1::uuid, 'bndl_' || replace(gen_random_uuid()::text, '-', ''), $2, $3, $4, $5, $6)
         ON CONFLICT (seller_id) WHERE status IN ('pending', 'processing') DO NOTHING
         RETURNING id::text",
    )
    .bind(seller)
    .bind(channel)
    .bind(amount)
    .bind(slots)
    .bind(days)
    .bind(last3)
    .fetch_optional(db)
    .await
}

pub async fn set_provider_ref(
    db: &PgPool,
    id: &str,
    provider_ref: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE bundle_purchases SET provider_ref = $2 WHERE id = $1::uuid")
        .bind(id)
        .bind(provider_ref)
        .execute(db)
        .await
        .map(|_| ())
}

pub async fn set_processing(db: &PgPool, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE bundle_purchases SET status = 'processing' WHERE id = $1::uuid AND status = 'pending'",
    )
    .bind(id)
    .execute(db)
    .await
    .map(|_| ())
}

/// Ends a purchase that is still waiting as `failed` or `expired`. False if it already moved on.
pub async fn close(db: &PgPool, id: &str, status: &str) -> Result<bool, sqlx::Error> {
    sqlx::query(
        "UPDATE bundle_purchases SET status = $2
         WHERE id = $1::uuid AND status IN ('pending', 'processing')",
    )
    .bind(id)
    .bind(status)
    .execute(db)
    .await
    .map(|r| r.rows_affected() > 0)
}

/// The payment is confirmed: the purchase becomes `paid` and the bundle runs from now. Exactly once
/// (a second call finds it already paid). A purchase wrongly expired by a slow check can still be
/// paid, so money taken is never lost. False if it was already paid or failed. Listings paused for
/// space come back in the same step.
pub async fn mark_paid(db: &PgPool, id: &str) -> Result<bool, sqlx::Error> {
    let mut tx = db.begin().await?;
    let seller: Option<String> =
        sqlx::query_scalar("SELECT seller_id::text FROM bundle_purchases WHERE id = $1::uuid")
            .bind(id)
            .fetch_optional(&mut *tx)
            .await?;
    let Some(seller) = seller else {
        return Ok(false);
    };
    listing_space::lock(&mut tx, &seller).await?;
    let paid = sqlx::query(
        "UPDATE bundle_purchases
         SET status = 'paid', paid_at = now(), starts_at = now(),
             ends_at = now() + days * interval '1 day'
         WHERE id = $1::uuid AND status IN ('pending', 'processing', 'expired')",
    )
    .bind(id)
    .execute(&mut *tx)
    .await?
    .rows_affected()
        > 0;
    if paid {
        listing_space::bring_back(&mut tx, &seller).await?;
    }
    tx.commit().await?;
    Ok(paid)
}

pub async fn touch_checked(db: &PgPool, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE bundle_purchases SET checked_at = now() WHERE id = $1::uuid")
        .bind(id)
        .execute(db)
        .await
        .map(|_| ())
}

pub async fn find_mine(
    db: &PgPool,
    seller: &str,
    id: &str,
) -> Result<Option<Purchase>, sqlx::Error> {
    sqlx::query_as::<_, Purchase>(&format!(
        "SELECT {PURCHASE} FROM bundle_purchases WHERE id = $1::uuid AND seller_id = $2::uuid"
    ))
    .bind(id)
    .bind(seller)
    .fetch_optional(db)
    .await
}

const ROW: &str = "id::text AS id, reference, amount, provider_ref,
                   (checked_at IS NULL OR checked_at < now() - interval '15 seconds') AS check_due";

pub async fn row(db: &PgPool, id: &str) -> Result<Option<PurchaseRow>, sqlx::Error> {
    sqlx::query_as::<_, PurchaseRow>(&format!(
        "SELECT {ROW} FROM bundle_purchases WHERE id = $1::uuid"
    ))
    .bind(id)
    .fetch_optional(db)
    .await
}

pub async fn by_provider_ref(
    db: &PgPool,
    provider_ref: &str,
) -> Result<Option<PurchaseRow>, sqlx::Error> {
    sqlx::query_as::<_, PurchaseRow>(&format!(
        "SELECT {ROW} FROM bundle_purchases WHERE provider_ref = $1"
    ))
    .bind(provider_ref)
    .fetch_optional(db)
    .await
}

/// Stores a webhook once. False when this event was already seen (Notch Pay retries).
pub async fn record_event(
    db: &PgPool,
    event_id: &str,
    kind: &str,
    purchase_id: Option<&str>,
) -> Result<bool, sqlx::Error> {
    sqlx::query(
        "INSERT INTO payment_events (event_id, type, purchase_id) VALUES ($1, $2, $3::uuid)
         ON CONFLICT (event_id) DO NOTHING",
    )
    .bind(event_id)
    .bind(kind)
    .bind(purchase_id)
    .execute(db)
    .await
    .map(|r| r.rows_affected() > 0)
}

/// Purchases still waiting after two minutes: the safety net asks Notch Pay about each.
pub async fn waiting_too_long(db: &PgPool) -> Result<Vec<String>, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT provider_ref FROM bundle_purchases
         WHERE status IN ('pending', 'processing') AND provider_ref IS NOT NULL
           AND created_at < now() - interval '2 minutes'
         ORDER BY created_at LIMIT 50",
    )
    .fetch_all(db)
    .await
}

/// Purchases nobody paid after ten minutes become `expired`.
pub async fn expire_old(db: &PgPool) -> Result<u64, sqlx::Error> {
    sqlx::query(
        "UPDATE bundle_purchases SET status = 'expired'
         WHERE status IN ('pending', 'processing') AND created_at < now() - interval '10 minutes'",
    )
    .execute(db)
    .await
    .map(|r| r.rows_affected())
}

/// When the seller's last running bundle ends, if there is one.
pub async fn active_until(db: &PgPool, seller: &str) -> Result<Option<String>, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT max(ends_at)::text FROM bundle_purchases
         WHERE seller_id = $1::uuid AND status = 'paid' AND ends_at > now()",
    )
    .bind(seller)
    .fetch_one(db)
    .await
}

pub async fn admin_list(db: &PgPool) -> Result<Vec<AdminPurchase>, sqlx::Error> {
    sqlx::query_as::<_, AdminPurchase>(
        "SELECT b.id::text AS id, s.display_name AS seller_name, b.phone_last3, b.channel, b.amount,
                b.status, b.created_at::text AS created_at, b.paid_at::text AS paid_at,
                b.ends_at::text AS ends_at
         FROM bundle_purchases b JOIN seller_profiles s ON s.profile_id = b.seller_id
         ORDER BY b.created_at DESC LIMIT 200",
    )
    .fetch_all(db)
    .await
}

/// What sellers paid in confirmed purchases, and how many bundles are running.
pub async fn admin_totals(db: &PgPool) -> Result<(i64, i64), sqlx::Error> {
    sqlx::query_as(
        "SELECT COALESCE(sum(amount) FILTER (WHERE status = 'paid'), 0)::bigint,
                count(*) FILTER (WHERE status = 'paid' AND ends_at > now())
         FROM bundle_purchases",
    )
    .fetch_one(db)
    .await
}
