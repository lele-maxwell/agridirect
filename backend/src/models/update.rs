//! The team's updates for sellers.

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(FromRow, Serialize)]
pub struct TeamUpdate {
    pub id: String,
    pub title: String,
    pub body: String,
    pub created_at: String,
}

#[derive(Deserialize)]
pub struct UpdateInput {
    pub title: String,
    pub body: String,
}
