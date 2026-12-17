//! SQL for people's profiles.

use sqlx::PgPool;

use crate::models::profile::{Profile, Registration, SellerReview};

pub async fn find_profile(db: &PgPool, id: &str) -> Result<Option<Profile>, sqlx::Error> {
    sqlx::query_as::<_, Profile>(
        "SELECT p.role, p.full_name, p.town, r.slug AS region, p.language, p.account_status
         FROM profiles p
         LEFT JOIN regions r ON r.id = p.region_id
         WHERE p.id = $1::uuid",
    )
    .bind(id)
    .fetch_optional(db)
    .await
}

pub async fn region_id(db: &PgPool, slug: &str) -> Result<Option<String>, sqlx::Error> {
    sqlx::query_scalar::<_, String>("SELECT id::text FROM regions WHERE slug = $1 AND active")
        .bind(slug)
        .fetch_optional(db)
        .await
}

pub enum Created {
    Yes,
    /// There is already a profile with this id or this phone.
    AlreadyThere,
}

/// Creates the profile and the (not yet public) seller shop together, or neither.
pub async fn create_seller(
    db: &PgPool,
    id: &str,
    phone: &str,
    reg: &Registration,
    region_id: &str,
) -> Result<Created, sqlx::Error> {
    let mut tx = db.begin().await?;
    let inserted = sqlx::query(
        "INSERT INTO profiles (id, role, full_name, phone, region_id, town, language)
         VALUES ($1::uuid, $2, $3, $4, $5::uuid, $6, $7)
         ON CONFLICT DO NOTHING",
    )
    .bind(id)
    .bind(&reg.kind)
    .bind(&reg.full_name)
    .bind(phone)
    .bind(region_id)
    .bind(&reg.town)
    .bind(&reg.language)
    .execute(&mut *tx)
    .await?
    .rows_affected();
    if inserted == 0 {
        return Ok(Created::AlreadyThere);
    }
    sqlx::query("INSERT INTO seller_profiles (profile_id, display_name) VALUES ($1::uuid, $2)")
        .bind(id)
        .bind(&reg.display_name)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(Created::Yes)
}

pub async fn list_sellers(db: &PgPool, status: &str) -> Result<Vec<SellerReview>, sqlx::Error> {
    sqlx::query_as::<_, SellerReview>(
        "SELECT p.id::text AS id, p.role AS kind, p.full_name, s.display_name, p.phone,
                r.slug AS region, p.town, p.account_status, p.created_at::text AS created_at
         FROM profiles p
         JOIN seller_profiles s ON s.profile_id = p.id
         LEFT JOIN regions r ON r.id = p.region_id
         WHERE p.account_status = $1 AND p.role IN ('farmer', 'cooperative')
         ORDER BY p.created_at",
    )
    .bind(status)
    .fetch_all(db)
    .await
}

/// Approve (public from now on) or reject (not public). Returns false if there is no such seller.
pub async fn review_seller(db: &PgPool, id: &str, approve: bool) -> Result<bool, sqlx::Error> {
    let mut tx = db.begin().await?;
    let changed = sqlx::query(
        "UPDATE profiles SET account_status = $2, updated_at = now()
         WHERE id = $1::uuid AND role IN ('farmer', 'cooperative')",
    )
    .bind(id)
    .bind(if approve { "active" } else { "rejected" })
    .execute(&mut *tx)
    .await?
    .rows_affected();
    if changed == 0 {
        return Ok(false);
    }
    sqlx::query(
        "UPDATE seller_profiles
         SET verified_at = CASE WHEN $2 THEN COALESCE(verified_at, now()) ELSE NULL END,
             updated_at = now()
         WHERE profile_id = $1::uuid",
    )
    .bind(id)
    .bind(approve)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(true)
}
