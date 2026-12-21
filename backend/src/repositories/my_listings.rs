//! SQL for a seller's own listings and for the admin's listing review.

use sqlx::PgPool;

use crate::models::my_listing::{ListingInput, ListingReview, MyListing};

/// A live listing asks its seller "still available?" after the reminder days without a confirmation,
/// and hides by itself 7 days later. Both come from the platform rules the admin can change, so they
/// are SQL expressions that are pasted into the queries.
pub const REMINDER_DAYS: &str = "(SELECT reminder_days FROM platform_rules)";
pub const HIDE_DAYS: &str = "(SELECT reminder_days + 7 FROM platform_rules)";

fn mine() -> String {
    format!(
        "SELECT l.id::text AS id, c.slug AS category, l.title_en AS title,
        l.description_en AS description, l.quantity::float8 AS quantity, l.unit,
        l.min_order_qty::float8 AS min_order_qty, l.price::float8 AS price,
        l.available_until::text AS available_until, l.status,
        (l.status = 'active' AND l.last_confirmed_at < now() - make_interval(days => {REMINDER_DAYS})) AS needs_confirmation,
        COALESCE(l.status = 'active' AND l.last_confirmed_at < now() - make_interval(days => {REMINDER_DAYS})
           AND l.reminded_at > l.last_confirmed_at, false) AS team_reminded,
        l.updated_at::text AS updated_at, l.view_count AS views,
        (SELECT count(*) FROM contact_requests c WHERE c.listing_id = l.id)::int8 AS contact_taps
     FROM listings l JOIN produce_categories c ON c.id = l.category_id"
    )
}

/// Is this date today or later, and within the next 400 days?
pub async fn date_ok(db: &PgPool, date: &str) -> Result<bool, sqlx::Error> {
    sqlx::query_scalar("SELECT $1::date >= current_date AND $1::date <= current_date + 400")
        .bind(date)
        .fetch_one(db)
        .await
}

/// Is this person an approved seller (active profile, with a town and region)?
pub async fn is_approved_seller(db: &PgPool, id: &str) -> Result<bool, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT EXISTS (SELECT 1 FROM profiles p JOIN seller_profiles s ON s.profile_id = p.id
         WHERE p.id = $1::uuid AND p.role IN ('farmer', 'cooperative') AND p.account_status = 'active'
           AND p.region_id IS NOT NULL AND p.town IS NOT NULL)",
    )
    .bind(id)
    .fetch_one(db)
    .await
}

pub async fn list_mine(db: &PgPool, owner: &str) -> Result<Vec<MyListing>, sqlx::Error> {
    sqlx::query_as::<_, MyListing>(&format!(
        "{} WHERE l.owner_id = $1::uuid ORDER BY l.created_at DESC",
        mine()
    ))
    .bind(owner)
    .fetch_all(db)
    .await
}

pub async fn find_mine(
    db: &PgPool,
    owner: &str,
    id: &str,
) -> Result<Option<MyListing>, sqlx::Error> {
    sqlx::query_as::<_, MyListing>(&format!(
        "{} WHERE l.owner_id = $1::uuid AND l.id = $2::uuid",
        mine()
    ))
    .bind(owner)
    .bind(id)
    .fetch_optional(db)
    .await
}

/// Creates a draft. Returns its id, or None if the category does not exist.
pub async fn create(
    db: &PgPool,
    owner: &str,
    l: &ListingInput,
) -> Result<Option<String>, sqlx::Error> {
    sqlx::query_scalar(
        "INSERT INTO listings (owner_id, category_id, region_id, town, title_en, title_fr,
             description_en, description_fr, quantity, unit, min_order_qty, price, price_unit,
             available_until, status, client_key)
         SELECT p.id, c.id, p.region_id, p.town, $3, $3, $4, $4, $5::float8, $6, $7::float8,
                $8::float8, CASE WHEN $8::float8 IS NULL THEN NULL ELSE $6 END, $9::date, 'draft', $10::uuid
         FROM profiles p, produce_categories c
         WHERE p.id = $1::uuid AND c.slug = $2 AND c.active
         ON CONFLICT (owner_id, client_key) WHERE client_key IS NOT NULL DO NOTHING
         RETURNING id::text",
    )
    .bind(owner)
    .bind(&l.category)
    .bind(&l.title)
    .bind(&l.description)
    .bind(l.quantity)
    .bind(&l.unit)
    .bind(l.min_order_qty)
    .bind(l.price)
    .bind(&l.available_until)
    .bind(&l.client_key)
    .fetch_optional(db)
    .await
}

/// The id of the listing this seller already made with this key, if any.
pub async fn id_by_client_key(
    db: &PgPool,
    owner: &str,
    key: &str,
) -> Result<Option<String>, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT id::text FROM listings WHERE owner_id = $1::uuid AND client_key = $2::uuid",
    )
    .bind(owner)
    .bind(key)
    .fetch_optional(db)
    .await
}

/// Changes a draft or a rejected listing (it becomes a draft again). False if there is none.
pub async fn update(
    db: &PgPool,
    owner: &str,
    id: &str,
    l: &ListingInput,
) -> Result<bool, sqlx::Error> {
    let rows = sqlx::query(
        "UPDATE listings SET category_id = c.id, title_en = $4, title_fr = $4,
             description_en = $5, description_fr = $5, quantity = $6::float8, unit = $7,
             min_order_qty = $8::float8, price = $9::float8,
             price_unit = CASE WHEN $9::float8 IS NULL THEN NULL ELSE $7 END,
             available_until = $10::date, status = 'draft', updated_at = now()
         FROM produce_categories c
         WHERE listings.owner_id = $1::uuid AND listings.id = $2::uuid AND c.slug = $3 AND c.active
           AND listings.status IN ('draft', 'rejected')",
    )
    .bind(owner)
    .bind(id)
    .bind(&l.category)
    .bind(&l.title)
    .bind(&l.description)
    .bind(l.quantity)
    .bind(&l.unit)
    .bind(l.min_order_qty)
    .bind(l.price)
    .bind(&l.available_until)
    .execute(db)
    .await?
    .rows_affected();
    Ok(rows > 0)
}

/// Changes a live or paused listing. A small change (`review` false) keeps the status; a big one
/// sends it back to the team. False if there is no such listing in one of those states.
pub async fn update_live(
    db: &PgPool,
    owner: &str,
    id: &str,
    l: &ListingInput,
    review: bool,
) -> Result<bool, sqlx::Error> {
    let rows = sqlx::query(
        "UPDATE listings SET category_id = c.id, title_en = $4, title_fr = $4,
             description_en = $5, description_fr = $5, quantity = $6::float8, unit = $7,
             min_order_qty = $8::float8, price = $9::float8,
             price_unit = CASE WHEN $9::float8 IS NULL THEN NULL ELSE $7 END,
             available_until = $10::date,
             status = CASE WHEN $11 THEN 'pending_review' ELSE listings.status END,
             updated_at = now()
         FROM produce_categories c
         WHERE listings.owner_id = $1::uuid AND listings.id = $2::uuid AND c.slug = $3 AND c.active
           AND listings.status IN ('active', 'paused')",
    )
    .bind(owner)
    .bind(id)
    .bind(&l.category)
    .bind(&l.title)
    .bind(&l.description)
    .bind(l.quantity)
    .bind(&l.unit)
    .bind(l.min_order_qty)
    .bind(l.price)
    .bind(&l.available_until)
    .bind(review)
    .execute(db)
    .await?
    .rows_affected();
    Ok(rows > 0)
}

/// Statuses that use up one of a seller's listing spaces. A draft (or a rejected listing being
/// changed) does not; deleting a listing frees its space.
const COUNTED: &str = "'pending_review', 'active', 'paused', 'sold', 'expired'";

/// How many spaces this seller has used.
pub async fn used_spaces(db: &PgPool, owner: &str) -> Result<i64, sqlx::Error> {
    sqlx::query_scalar(&format!(
        "SELECT count(*) FROM listings WHERE owner_id = $1::uuid AND status IN ({COUNTED})"
    ))
    .bind(owner)
    .fetch_one(db)
    .await
}

/// The seller's own limit, if an admin set one.
pub async fn limit_override(db: &PgPool, owner: &str) -> Result<Option<i32>, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT listing_limit_override FROM seller_profiles WHERE profile_id = $1::uuid",
    )
    .bind(owner)
    .fetch_optional(db)
    .await
    .map(Option::flatten)
}

/// Draft -> waiting for review, only while the seller has a free space. False if it is not the
/// owner's draft, or the seller is full. The seller row is locked while counting, so two sends
/// at once cannot both take the last space.
pub async fn submit(
    db: &PgPool,
    owner: &str,
    id: &str,
    default_limit: i32,
) -> Result<bool, sqlx::Error> {
    let mut tx = db.begin().await?;
    sqlx::query("SELECT 1 FROM seller_profiles WHERE profile_id = $1::uuid FOR UPDATE")
        .bind(owner)
        .execute(&mut *tx)
        .await?;
    let rows = sqlx::query(&format!(
        "UPDATE listings SET status = 'pending_review', updated_at = now()
         WHERE owner_id = $1::uuid AND id = $2::uuid AND status = 'draft'
           AND (SELECT count(*) FROM listings
                WHERE owner_id = $1::uuid AND status IN ({COUNTED}))
               < COALESCE((SELECT listing_limit_override FROM seller_profiles
                           WHERE profile_id = $1::uuid), $3)"
    ))
    .bind(owner)
    .bind(id)
    .bind(default_limit)
    .execute(&mut *tx)
    .await?
    .rows_affected();
    tx.commit().await?;
    Ok(rows > 0)
}

pub async fn list_for_review(db: &PgPool, status: &str) -> Result<Vec<ListingReview>, sqlx::Error> {
    sqlx::query_as::<_, ListingReview>(
        "SELECT l.id::text AS id, l.title_en AS title, l.description_en AS description,
                s.display_name AS seller_name, c.slug AS category, l.quantity::float8 AS quantity,
                l.unit, l.min_order_qty::float8 AS min_order_qty, l.price::float8 AS price,
                l.town, l.available_until::text AS available_until, l.status,
                l.created_at::text AS created_at
         FROM listings l
         JOIN produce_categories c ON c.id = l.category_id
         JOIN seller_profiles s ON s.profile_id = l.owner_id
         WHERE l.status = $1 AND NOT l.is_demo
         ORDER BY l.updated_at",
    )
    .bind(status)
    .fetch_all(db)
    .await
}

/// Waiting listing -> active (public) or rejected. False if it is not waiting.
pub async fn review(db: &PgPool, id: &str, approve: bool) -> Result<bool, sqlx::Error> {
    let rows = sqlx::query(
        "UPDATE listings
         SET status = CASE WHEN $2 THEN 'active' ELSE 'rejected' END,
             last_confirmed_at = CASE WHEN $2 THEN now() ELSE last_confirmed_at END,
             updated_at = now()
         WHERE id = $1::uuid AND status = 'pending_review'",
    )
    .bind(id)
    .bind(approve)
    .execute(db)
    .await?
    .rows_affected();
    Ok(rows > 0)
}
