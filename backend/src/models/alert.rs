//! A seller's Alerts: worked out from data we already keep, nothing is stored per alert.

use serde::Serialize;
use sqlx::FromRow;

/// One line of the Alerts list. No buyer phone number.
#[derive(FromRow, Serialize)]
pub struct Alert {
    /// `request`, `rejected`, `confirm`, `team_reminder`, `update`, `bundle_active`, `bundle_soon`
    /// or `bundle_paused`.
    pub kind: String,
    /// For a request: `call` or `whatsapp`. For an update: the message.
    pub detail: String,
    /// For a request: the buyer's name.
    pub who: String,
    pub title: Option<String>,
    pub at: String,
    /// For a running bundle: when it ends.
    pub until: Option<String>,
    /// `bundle_active`: the listings it adds. `bundle_soon`: live listings that will be paused.
    /// `bundle_paused`: listings paused now.
    pub count: Option<i64>,
}

#[derive(Serialize)]
pub struct Alerts {
    /// When the seller last opened the page; alerts after this are unseen.
    pub seen_at: Option<String>,
    pub items: Vec<Alert>,
}
