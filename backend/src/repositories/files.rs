//! SQL that says which stored files are still used.

use sqlx::PgPool;

use crate::storage::{BUCKET, MEDIA_BUCKET, PRIVATE_BUCKET};

/// Does the database know any file at all?
pub async fn any(db: &PgPool) -> Result<bool, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT EXISTS (SELECT 1 FROM listing_images)
             OR EXISTS (SELECT 1 FROM seller_profiles WHERE photo_key IS NOT NULL)
             OR EXISTS (SELECT 1 FROM cooperative_details WHERE certificate_key IS NOT NULL)",
    )
    .fetch_one(db)
    .await
}

/// Of these names in a bucket, the ones nothing uses. An unknown bucket gives none.
pub async fn unused(
    db: &PgPool,
    bucket: &str,
    keys: &[String],
) -> Result<Vec<String>, sqlx::Error> {
    let sql = match bucket {
        BUCKET => {
            "SELECT k FROM unnest($1::text[]) k
             WHERE NOT EXISTS (SELECT 1 FROM listing_images WHERE object_key = k)"
        }
        MEDIA_BUCKET => {
            "SELECT k FROM unnest($1::text[]) k
             WHERE NOT EXISTS (SELECT 1 FROM seller_profiles WHERE photo_key = k)"
        }
        PRIVATE_BUCKET => {
            "SELECT k FROM unnest($1::text[]) k
             WHERE NOT EXISTS (SELECT 1 FROM cooperative_details WHERE certificate_key = k)"
        }
        _ => return Ok(Vec::new()),
    };
    sqlx::query_scalar(sql).bind(keys).fetch_all(db).await
}
