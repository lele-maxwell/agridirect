//! SQL for listing photos (the rows; the files are in storage).

use sqlx::PgPool;

pub const MAX_PHOTOS: i64 = 5;

/// (listing id, photo id, file key, has a small copy) for these listings, in display order.
pub async fn for_listings(
    db: &PgPool,
    listing_ids: &[String],
) -> Result<Vec<(String, String, String, bool)>, sqlx::Error> {
    sqlx::query_as::<_, (String, String, String, bool)>(
        "SELECT listing_id::text, id::text, object_key, has_small FROM listing_images
         WHERE listing_id = ANY($1::uuid[]) ORDER BY position, created_at",
    )
    .bind(listing_ids)
    .fetch_all(db)
    .await
}

pub async fn count(db: &PgPool, listing_id: &str) -> Result<i64, sqlx::Error> {
    sqlx::query_scalar("SELECT count(*) FROM listing_images WHERE listing_id = $1::uuid")
        .bind(listing_id)
        .fetch_one(db)
        .await
}

/// Adds a photo to the owner's draft (or rejected) listing, if there is room.
/// False if the listing is not theirs, not editable, or already has the most photos.
pub async fn add(
    db: &PgPool,
    owner: &str,
    listing_id: &str,
    key: &str,
    has_small: bool,
) -> Result<bool, sqlx::Error> {
    let rows = sqlx::query(
        "INSERT INTO listing_images (listing_id, object_key, has_small, position)
         SELECT l.id, $3, $5, (SELECT count(*) FROM listing_images i WHERE i.listing_id = l.id)
         FROM listings l
         WHERE l.id = $2::uuid AND l.owner_id = $1::uuid AND l.status IN ('draft', 'rejected', 'active', 'paused')
           AND (SELECT count(*) FROM listing_images i WHERE i.listing_id = l.id) < $4
         ON CONFLICT DO NOTHING",
    )
    .bind(owner)
    .bind(listing_id)
    .bind(key)
    .bind(MAX_PHOTOS)
    .bind(has_small)
    .execute(db)
    .await?
    .rows_affected();
    Ok(rows > 0)
}

pub async fn remove(
    db: &PgPool,
    owner: &str,
    listing_id: &str,
    photo_id: &str,
) -> Result<bool, sqlx::Error> {
    let rows = sqlx::query(
        "DELETE FROM listing_images i USING listings l
         WHERE i.id = $3::uuid AND i.listing_id = l.id AND l.id = $2::uuid
           AND l.owner_id = $1::uuid AND l.status IN ('draft', 'rejected', 'active', 'paused')",
    )
    .bind(owner)
    .bind(listing_id)
    .bind(photo_id)
    .execute(db)
    .await?
    .rows_affected();
    Ok(rows > 0)
}

/// Is this file already recorded as a photo of this listing?
pub async fn has_key(db: &PgPool, listing_id: &str, key: &str) -> Result<bool, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT EXISTS (SELECT 1 FROM listing_images WHERE listing_id = $1::uuid AND object_key = $2)",
    )
    .bind(listing_id)
    .bind(key)
    .fetch_one(db)
    .await
}
