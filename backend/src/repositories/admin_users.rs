//! SQL for the admin's users list and for suspending and reactivating accounts.

use sqlx::PgPool;

use crate::models::admin::AdminUser;

use super::audit;

/// The people the admin can look at, filtered by a chip and a search text. The chip is matched
/// against a fixed list here, never pasted into the query.
pub async fn list(db: &PgPool, kind: &str, search: &str) -> Result<Vec<AdminUser>, sqlx::Error> {
    let filter = match kind {
        "farmer" => "p.role = 'farmer'",
        "cooperative" => "p.role = 'cooperative'",
        "buyer" => "p.role = 'buyer'",
        "pending" => "p.account_status = 'pending'",
        "suspended" => "p.account_status = 'suspended'",
        _ => "true",
    };
    sqlx::query_as::<_, AdminUser>(&format!(
        "SELECT p.id::text AS id, p.role, p.full_name, s.display_name, p.phone, p.town,
                p.account_status, p.created_at::text AS created_at,
                (CASE WHEN p.role = 'buyer'
                      THEN (SELECT count(*) FROM contact_requests c WHERE c.buyer_id = p.id)
                      ELSE (SELECT count(*) FROM listings l
                            WHERE l.owner_id = p.id AND l.status <> 'draft') END)::bigint AS activity
         FROM profiles p
         LEFT JOIN seller_profiles s ON s.profile_id = p.id
         WHERE p.role <> 'admin' AND NOT COALESCE(s.is_demo, false) AND {filter}
           AND ($1 = '' OR strpos(lower(p.full_name), lower($1)) > 0
                OR strpos(lower(COALESCE(s.display_name, '')), lower($1)) > 0
                OR strpos(p.phone, $1) > 0)
         ORDER BY p.created_at DESC LIMIT 200"
    ))
    .bind(search)
    .fetch_all(db)
    .await
}

pub enum Changed {
    Yes,
    /// No such person (or an admin).
    NotFound,
    /// The account is not in the state this needs.
    WrongState,
}

/// Active -> suspended (or suspended -> active), with the activity entry saved in the same
/// transaction. A suspended seller keeps the reason on their shop record to read; reactivating
/// clears it.
pub async fn set_suspended(
    db: &PgPool,
    admin: (&str, &str),
    id: &str,
    suspend: bool,
    reason: Option<&str>,
) -> Result<Changed, sqlx::Error> {
    let mut tx = db.begin().await?;
    let found: Option<(String, String)> = sqlx::query_as(
        "SELECT role, account_status FROM profiles
         WHERE id = $1::uuid AND role <> 'admin' FOR UPDATE",
    )
    .bind(id)
    .fetch_optional(&mut *tx)
    .await?;
    let Some((role, status)) = found else {
        return Ok(Changed::NotFound);
    };
    let (from, to) = if suspend {
        ("active", "suspended")
    } else {
        ("suspended", "active")
    };
    if status != from {
        return Ok(Changed::WrongState);
    }
    sqlx::query("UPDATE profiles SET account_status = $2, updated_at = now() WHERE id = $1::uuid")
        .bind(id)
        .bind(to)
        .execute(&mut *tx)
        .await?;
    if role != "buyer" {
        sqlx::query(
            "UPDATE seller_profiles SET review_note = $2, updated_at = now()
             WHERE profile_id = $1::uuid",
        )
        .bind(id)
        .bind(if suspend { reason } else { None })
        .execute(&mut *tx)
        .await?;
    }
    let (kind, action) = match (role.as_str(), suspend) {
        ("buyer", true) => ("buyer", "buyer_block"),
        ("buyer", false) => ("buyer", "buyer_unblock"),
        (_, true) => ("seller", "seller_suspend"),
        (_, false) => ("seller", "seller_reactivate"),
    };
    audit::record(&mut *tx, admin.0, admin.1, action, kind, id, reason).await?;
    tx.commit().await?;
    Ok(Changed::Yes)
}
