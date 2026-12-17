//! SQL for a seller's profile photo and a cooperative's certificate (file names only).

use sqlx::PgPool;

/// The role and account status of a registered seller (a farmer or a cooperative).
pub async fn who(db: &PgPool, id: &str) -> Result<Option<(String, String)>, sqlx::Error> {
    sqlx::query_as(
        "SELECT p.role, p.account_status FROM profiles p
         JOIN seller_profiles s ON s.profile_id = p.id
         WHERE p.id = $1::uuid AND p.role IN ('farmer', 'cooperative')",
    )
    .bind(id)
    .fetch_optional(db)
    .await
}

/// Sets (or, with None, clears) the profile photo.
pub async fn set_photo(db: &PgPool, id: &str, key: Option<&str>) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE seller_profiles SET photo_key = $2, updated_at = now() WHERE profile_id = $1::uuid",
    )
    .bind(id)
    .bind(key)
    .execute(db)
    .await?;
    Ok(())
}

/// Records the certificate. False if this seller has no cooperative papers.
pub async fn set_certificate(db: &PgPool, id: &str, key: &str) -> Result<bool, sqlx::Error> {
    let rows = sqlx::query(
        "UPDATE cooperative_details SET certificate_key = $2, updated_at = now()
         WHERE profile_id = $1::uuid",
    )
    .bind(id)
    .bind(key)
    .execute(db)
    .await?
    .rows_affected();
    Ok(rows > 0)
}

/// The certificate's file name, if one was sent.
pub async fn certificate_key(db: &PgPool, id: &str) -> Result<Option<String>, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT certificate_key FROM cooperative_details WHERE profile_id = $1::uuid",
    )
    .bind(id)
    .fetch_optional(db)
    .await
    .map(Option::flatten)
}
