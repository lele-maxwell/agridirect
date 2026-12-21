//! SQL for people's profiles.

use sqlx::PgPool;

use std::collections::HashMap;

use crate::models::profile::{
    CooperativeInput, CooperativeRow, Profile, Registration, SellerReview, ShopInput,
};

pub async fn find_profile(db: &PgPool, id: &str) -> Result<Option<Profile>, sqlx::Error> {
    sqlx::query_as::<_, Profile>(
        "SELECT p.role, p.full_name, p.town, r.slug AS region, p.language, p.account_status,
                s.display_name, s.review_note, s.photo_key
         FROM profiles p
         LEFT JOIN regions r ON r.id = p.region_id
         LEFT JOIN seller_profiles s ON s.profile_id = p.id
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
    if let Some(c) = &reg.cooperative {
        save_cooperative(&mut tx, id, c).await?;
    }
    tx.commit().await?;
    Ok(Created::Yes)
}

pub async fn list_sellers(db: &PgPool, status: &str) -> Result<Vec<SellerReview>, sqlx::Error> {
    sqlx::query_as::<_, SellerReview>(
        "SELECT p.id::text AS id, p.role AS kind, p.full_name, s.display_name, p.phone,
                r.slug AS region, p.town, p.account_status, s.review_note,
                p.created_at::text AS created_at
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

/// Approve (public from now on) or reject with a reason (not public). Returns false if there is
/// no such seller. Approving clears any earlier reason.
pub async fn review_seller(
    db: &PgPool,
    id: &str,
    approve: bool,
    reason: Option<&str>,
) -> Result<bool, sqlx::Error> {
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
             review_note = CASE WHEN $2 THEN NULL ELSE $3 END,
             updated_at = now()
         WHERE profile_id = $1::uuid",
    )
    .bind(id)
    .bind(approve)
    .bind(reason)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(true)
}

/// Ask a waiting seller for changes: the account stays `pending` and carries the reason.
/// False if the seller is not waiting.
pub async fn ask_changes(db: &PgPool, id: &str, reason: &str) -> Result<bool, sqlx::Error> {
    let rows = sqlx::query(
        "UPDATE seller_profiles SET review_note = $2, updated_at = now()
         WHERE profile_id = $1::uuid AND EXISTS (
             SELECT 1 FROM profiles WHERE id = $1::uuid AND account_status = 'pending'
               AND role IN ('farmer', 'cooperative'))",
    )
    .bind(id)
    .bind(reason)
    .execute(db)
    .await?
    .rows_affected();
    Ok(rows > 0)
}

pub enum ShopEdit {
    NoProfile,
    /// Not an approved seller: waiting or rejected sellers use the registration form.
    NotApproved,
    Unchanged,
    /// Changed: the account is waiting for the team again.
    ToReview,
}

/// An approved seller changes the shop name or the place. A real change puts the account back in
/// the queue and clears the team's earlier note.
pub async fn edit_shop(
    db: &PgPool,
    id: &str,
    shop: &ShopInput,
    region_id: &str,
) -> Result<ShopEdit, sqlx::Error> {
    let mut tx = db.begin().await?;
    let current: Option<(String, Option<String>, Option<String>, String)> = sqlx::query_as(
        "SELECT p.account_status, p.region_id::text, p.town, COALESCE(s.display_name, '')
         FROM profiles p JOIN seller_profiles s ON s.profile_id = p.id
         WHERE p.id = $1::uuid AND p.role IN ('farmer', 'cooperative') FOR UPDATE OF p",
    )
    .bind(id)
    .fetch_optional(&mut *tx)
    .await?;
    let Some((status, region, town, name)) = current else {
        return Ok(ShopEdit::NoProfile);
    };
    if status != "active" {
        return Ok(ShopEdit::NotApproved);
    }
    if region.as_deref() == Some(region_id)
        && town.as_deref() == Some(shop.town.as_str())
        && name == shop.display_name
    {
        return Ok(ShopEdit::Unchanged);
    }
    sqlx::query(
        "UPDATE profiles SET region_id = $2::uuid, town = $3, account_status = 'pending',
             updated_at = now() WHERE id = $1::uuid",
    )
    .bind(id)
    .bind(region_id)
    .bind(&shop.town)
    .execute(&mut *tx)
    .await?;
    sqlx::query(
        "UPDATE seller_profiles SET display_name = $2, review_note = NULL, updated_at = now()
         WHERE profile_id = $1::uuid",
    )
    .bind(id)
    .bind(&shop.display_name)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(ShopEdit::ToReview)
}

pub enum Edited {
    Yes,
    /// No registration of this person.
    NoProfile,
    /// Already approved (or suspended): details are not edited here.
    Locked,
}

/// The seller fixes their own details while waiting or after a rejection. The account goes (back)
/// to the queue and the team's reason is cleared.
pub async fn edit_seller(
    db: &PgPool,
    id: &str,
    reg: &Registration,
    region_id: &str,
) -> Result<Edited, sqlx::Error> {
    let mut tx = db.begin().await?;
    let status: Option<String> = sqlx::query_scalar(
        "SELECT account_status FROM profiles
         WHERE id = $1::uuid AND role IN ('farmer', 'cooperative') FOR UPDATE",
    )
    .bind(id)
    .fetch_optional(&mut *tx)
    .await?;
    match status.as_deref() {
        None => return Ok(Edited::NoProfile),
        Some("pending" | "rejected") => {}
        Some(_) => return Ok(Edited::Locked),
    }
    sqlx::query(
        "UPDATE profiles SET role = $2, full_name = $3, region_id = $4::uuid, town = $5,
             language = $6, account_status = 'pending', updated_at = now()
         WHERE id = $1::uuid",
    )
    .bind(id)
    .bind(&reg.kind)
    .bind(&reg.full_name)
    .bind(region_id)
    .bind(&reg.town)
    .bind(&reg.language)
    .execute(&mut *tx)
    .await?;
    sqlx::query(
        "UPDATE seller_profiles SET display_name = $2, review_note = NULL, updated_at = now()
         WHERE profile_id = $1::uuid",
    )
    .bind(id)
    .bind(&reg.display_name)
    .execute(&mut *tx)
    .await?;
    match &reg.cooperative {
        Some(c) => save_cooperative(&mut tx, id, c).await?,
        None => {
            sqlx::query("DELETE FROM cooperative_details WHERE profile_id = $1::uuid")
                .bind(id)
                .execute(&mut *tx)
                .await?;
        }
    }
    tx.commit().await?;
    Ok(Edited::Yes)
}

const COOP_COLUMNS: &str =
    "contact_role, org_type, registration_number, year_registered, members, head_office";

/// A cooperative's own details, if it has any.
pub async fn cooperative_of(
    db: &PgPool,
    id: &str,
) -> Result<Option<CooperativeInput>, sqlx::Error> {
    sqlx::query_as::<_, CooperativeInput>(&format!(
        "SELECT {COOP_COLUMNS} FROM cooperative_details WHERE profile_id = $1::uuid"
    ))
    .bind(id)
    .fetch_optional(db)
    .await
}

/// The details of several cooperatives at once, by profile id.
pub async fn cooperatives_of(
    db: &PgPool,
    ids: &[String],
) -> Result<HashMap<String, (CooperativeInput, bool)>, sqlx::Error> {
    let rows = sqlx::query_as::<_, CooperativeRow>(&format!(
        "SELECT profile_id::text AS profile_id, {COOP_COLUMNS},
                (certificate_key IS NOT NULL) AS has_certificate FROM cooperative_details
         WHERE profile_id = ANY($1::uuid[])"
    ))
    .bind(ids)
    .fetch_all(db)
    .await?;
    Ok(rows
        .into_iter()
        .map(|r| (r.profile_id, (r.details, r.has_certificate)))
        .collect())
}

/// Saves (or replaces) a cooperative's details inside the caller's transaction.
async fn save_cooperative(
    tx: &mut sqlx::PgConnection,
    id: &str,
    c: &CooperativeInput,
) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO cooperative_details (profile_id, contact_role, org_type, registration_number,
             year_registered, members, head_office)
         VALUES ($1::uuid, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (profile_id) DO UPDATE SET contact_role = $2, org_type = $3,
             registration_number = $4, year_registered = $5, members = $6, head_office = $7,
             updated_at = now()",
    )
    .bind(id)
    .bind(&c.contact_role)
    .bind(&c.org_type)
    .bind(&c.registration_number)
    .bind(c.year_registered)
    .bind(c.members)
    .bind(&c.head_office)
    .execute(tx)
    .await?;
    Ok(())
}

/// Has this cooperative sent a certificate photo?
pub async fn has_certificate(db: &PgPool, id: &str) -> Result<bool, sqlx::Error> {
    sqlx::query_scalar(
        "SELECT EXISTS (SELECT 1 FROM cooperative_details
                        WHERE profile_id = $1::uuid AND certificate_key IS NOT NULL)",
    )
    .bind(id)
    .fetch_one(db)
    .await
}
