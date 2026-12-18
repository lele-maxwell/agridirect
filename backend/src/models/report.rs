//! Buyer reports of listings, as sent and as the admin reads them.

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Deserialize)]
pub struct ReportInput {
    pub listing_id: String,
    pub reason: String,
    /// Needed only when the person has no profile yet.
    pub buyer_name: Option<String>,
}

/// One listing's reports with the same outcome, for the admin.
#[derive(FromRow, Serialize)]
pub struct AdminReport {
    pub listing_id: String,
    pub title: String,
    pub listing_status: String,
    pub seller_id: String,
    pub seller_name: String,
    pub seller_status: String,
    pub count: i64,
    /// The reason of each report, newest first.
    pub reasons: Vec<String>,
    /// Who sent them (names only; the phone stays in Users).
    pub reporters: Vec<String>,
    pub status: String,
    pub last_at: String,
}
