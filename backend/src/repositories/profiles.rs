//! SQL for people's profiles.

use sqlx::PgPool;

use crate::models::profile::Profile;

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
