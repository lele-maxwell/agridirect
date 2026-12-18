//! SQL for signed-in devices (see `docs/features/device-session-cookie.md`).

use sqlx::{PgConnection, PgPool};

/// Sessions unused for this long, and revoked ones after a month, are deleted.
const KEEP_DAYS: i32 = 400;

pub async fn insert(
    db: &PgPool,
    cookie_hash: &[u8],
    user_id: &str,
    sealed: &[u8],
    label: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO device_sessions (cookie_hash, user_id, sealed_token, device_label)
         VALUES ($1, $2::uuid, $3, $4)",
    )
    .bind(cookie_hash)
    .bind(user_id)
    .bind(sealed)
    .bind(label)
    .execute(db)
    .await?;
    Ok(())
}

/// The live session for this cookie, locked until the transaction ends so that two tabs renewing
/// together take turns. Returns its id and the sealed token.
pub async fn lock_live(
    tx: &mut PgConnection,
    cookie_hash: &[u8],
) -> Result<Option<(String, Vec<u8>)>, sqlx::Error> {
    sqlx::query_as(
        "SELECT id::text, sealed_token FROM device_sessions
         WHERE cookie_hash = $1 AND revoked_at IS NULL FOR UPDATE",
    )
    .bind(cookie_hash)
    .fetch_optional(tx)
    .await
}

pub async fn store_token(
    tx: &mut PgConnection,
    id: &str,
    sealed: &[u8],
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE device_sessions SET sealed_token = $2, last_used_at = now() WHERE id = $1::uuid",
    )
    .bind(id)
    .bind(sealed)
    .execute(tx)
    .await?;
    Ok(())
}

pub async fn revoke_id(tx: &mut PgConnection, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query("UPDATE device_sessions SET revoked_at = now() WHERE id = $1::uuid")
        .bind(id)
        .execute(tx)
        .await?;
    Ok(())
}

/// Revokes the session for this cookie and gives back its sealed token (to end it at Keycloak).
pub async fn revoke(db: &PgPool, cookie_hash: &[u8]) -> Result<Option<Vec<u8>>, sqlx::Error> {
    sqlx::query_scalar(
        "UPDATE device_sessions SET revoked_at = now()
         WHERE cookie_hash = $1 AND revoked_at IS NULL RETURNING sealed_token",
    )
    .bind(cookie_hash)
    .fetch_optional(db)
    .await
}

/// Deletes old sessions. Safe to run from several API copies at once.
pub async fn clean_up(db: &PgPool) -> Result<u64, sqlx::Error> {
    Ok(sqlx::query(&format!(
        "DELETE FROM device_sessions
         WHERE (revoked_at IS NOT NULL AND revoked_at < now() - interval '30 days')
            OR last_used_at < now() - interval '{KEEP_DAYS} days'"
    ))
    .execute(db)
    .await?
    .rows_affected())
}
