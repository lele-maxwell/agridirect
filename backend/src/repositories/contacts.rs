//! SQL for buyer contact requests.

use sqlx::PgPool;

use crate::models::contact::{AdminRequest, Contactable, SellerRequest};

/// The seller of a public listing (active listing, active seller), or nothing.
pub async fn contactable(
    db: &PgPool,
    listing_id: &str,
) -> Result<Option<Contactable>, sqlx::Error> {
    sqlx::query_as::<_, Contactable>(
        "SELECT p.id::text AS seller_id, s.display_name AS seller_name, p.phone AS seller_phone
         FROM listings l
         JOIN seller_profiles s ON s.profile_id = l.owner_id
         JOIN profiles p ON p.id = s.profile_id
         WHERE l.id = $1::uuid AND l.status = 'active' AND l.available_until >= CURRENT_DATE
           AND p.account_status = 'active' AND s.verified_at IS NOT NULL",
    )
    .bind(listing_id)
    .fetch_optional(db)
    .await
}

/// The seller of a public shop (active, checked), or nothing.
pub async fn contactable_seller(
    db: &PgPool,
    seller_id: &str,
) -> Result<Option<Contactable>, sqlx::Error> {
    sqlx::query_as::<_, Contactable>(
        "SELECT p.id::text AS seller_id, s.display_name AS seller_name, p.phone AS seller_phone
         FROM seller_profiles s JOIN profiles p ON p.id = s.profile_id
         WHERE p.id = $1::uuid AND p.account_status = 'active' AND s.verified_at IS NOT NULL",
    )
    .bind(seller_id)
    .fetch_optional(db)
    .await
}

/// The buyer's name and status, if they have a profile.
pub async fn buyer(db: &PgPool, id: &str) -> Result<Option<(String, String)>, sqlx::Error> {
    sqlx::query_as::<_, (String, String)>(
        "SELECT full_name, account_status FROM profiles WHERE id = $1::uuid",
    )
    .bind(id)
    .fetch_optional(db)
    .await
}

/// Makes the buyer's profile. False when there already is one (or the phone is another person's).
pub async fn create_buyer(
    db: &PgPool,
    id: &str,
    phone: &str,
    name: &str,
    language: &str,
) -> Result<bool, sqlx::Error> {
    let n = sqlx::query(
        "INSERT INTO profiles (id, role, full_name, phone, language, account_status)
         VALUES ($1::uuid, 'buyer', $2, $3, $4, 'active')
         ON CONFLICT DO NOTHING",
    )
    .bind(id)
    .bind(name)
    .bind(phone)
    .bind(language)
    .execute(db)
    .await?
    .rows_affected();
    Ok(n == 1)
}

pub async fn recent_count(db: &PgPool, buyer: &str) -> Result<i64, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT count(*) FROM contact_requests
         WHERE buyer_id = $1::uuid AND created_at > now() - interval '1 hour'",
    )
    .bind(buyer)
    .fetch_one(db)
    .await
}

pub async fn log(
    db: &PgPool,
    buyer: &str,
    seller: &str,
    listing: Option<&str>,
    channel: &str,
) -> Result<String, sqlx::Error> {
    sqlx::query_scalar(
        "INSERT INTO contact_requests (buyer_id, seller_id, listing_id, channel)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4) RETURNING id::text",
    )
    .bind(buyer)
    .bind(seller)
    .bind(listing)
    .bind(channel)
    .fetch_one(db)
    .await
}

pub async fn for_seller(db: &PgPool, seller: &str) -> Result<Vec<SellerRequest>, sqlx::Error> {
    sqlx::query_as::<_, SellerRequest>(
        "SELECT c.id::text AS id, c.channel, b.full_name AS buyer_name,
                l.title_en AS listing_title, c.created_at::text AS created_at
         FROM contact_requests c
         JOIN profiles b ON b.id = c.buyer_id
         LEFT JOIN listings l ON l.id = c.listing_id
         WHERE c.seller_id = $1::uuid
         ORDER BY c.created_at DESC LIMIT 100",
    )
    .bind(seller)
    .fetch_all(db)
    .await
}

pub async fn for_admin(db: &PgPool) -> Result<Vec<AdminRequest>, sqlx::Error> {
    sqlx::query_as::<_, AdminRequest>(
        "SELECT c.id::text AS id, c.channel, b.full_name AS buyer_name, b.phone AS buyer_phone,
                s.display_name AS seller_name, l.title_en AS listing_title,
                c.created_at::text AS created_at
         FROM contact_requests c
         JOIN profiles b ON b.id = c.buyer_id
         JOIN seller_profiles s ON s.profile_id = c.seller_id
         LEFT JOIN listings l ON l.id = c.listing_id
         ORDER BY c.created_at DESC LIMIT 200",
    )
    .fetch_all(db)
    .await
}
