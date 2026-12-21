//! SQL for the team's updates.

use sqlx::PgPool;

use crate::models::update::TeamUpdate;

pub async fn recent(db: &PgPool) -> Result<Vec<TeamUpdate>, sqlx::Error> {
    sqlx::query_as::<_, TeamUpdate>(
        "SELECT id::text AS id, title, body, created_at::text AS created_at
         FROM team_updates ORDER BY created_at DESC LIMIT 50",
    )
    .fetch_all(db)
    .await
}

/// Saves an update and returns its id.
pub async fn add(db: &PgPool, admin: &str, title: &str, body: &str) -> Result<String, sqlx::Error> {
    sqlx::query_scalar(
        "INSERT INTO team_updates (title, body, created_by) VALUES ($1, $2, $3::uuid) RETURNING id::text",
    )
    .bind(title)
    .bind(body)
    .bind(admin)
    .fetch_one(db)
    .await
}

/// Removes an update and returns its title for the activity log; None if there is no such update.
pub async fn remove(db: &PgPool, id: &str) -> Result<Option<String>, sqlx::Error> {
    sqlx::query_scalar("DELETE FROM team_updates WHERE id = $1::uuid RETURNING title")
        .bind(id)
        .fetch_optional(db)
        .await
}
