//! What the admin's users list and activity log return. Phone numbers are for the team only.

use serde::Serialize;
use sqlx::FromRow;

/// One person in the admin's users list (never an admin).
#[derive(FromRow, Serialize)]
pub struct AdminUser {
    pub id: String,
    /// `farmer`, `cooperative` or `buyer`.
    pub role: String,
    pub full_name: String,
    /// The shop name, for sellers.
    pub display_name: Option<String>,
    pub phone: String,
    pub town: Option<String>,
    pub account_status: String,
    pub created_at: String,
    /// Listings (not drafts) for a seller; requests sent for a buyer.
    pub activity: i64,
}

/// One line of the activity log.
#[derive(FromRow, Serialize)]
pub struct Activity {
    pub id: String,
    pub actor_phone: String,
    pub action: String,
    /// `seller`, `buyer` or `listing`.
    pub entity_type: String,
    pub entity_id: String,
    pub entity_name: Option<String>,
    pub detail: Option<String>,
    pub created_at: String,
}
