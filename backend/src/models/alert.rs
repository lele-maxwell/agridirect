//! A seller's Alerts: worked out from data we already keep, nothing is stored per alert.

use serde::Serialize;
use sqlx::FromRow;

/// One line of the Alerts list. No buyer phone number.
#[derive(FromRow, Serialize)]
pub struct Alert {
    /// `request`, `rejected`, `confirm`, `team_reminder` or `update`.
    pub kind: String,
    /// For a request: `call` or `whatsapp`. For an update: the message.
    pub detail: String,
    /// For a request: the buyer's name.
    pub who: String,
    pub title: Option<String>,
    pub at: String,
}

#[derive(Serialize)]
pub struct Alerts {
    /// When the seller last opened the page; alerts after this are unseen.
    pub seen_at: Option<String>,
    pub items: Vec<Alert>,
}
