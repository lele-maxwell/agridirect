//! Bundles: extra listing spaces for some days, paid with Mobile Money.

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

/// One pack: how many listings it adds and what it costs (whole XAF).
#[derive(FromRow, Serialize, Deserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub struct Pack {
    pub slots: i32,
    pub price: i32,
}

/// What the seller is offered now (set in Platform rules).
#[derive(Serialize)]
pub struct Offer {
    /// Smallest first.
    pub packs: Vec<Pack>,
    pub days: i32,
    pub currency: &'static str,
    /// False while payments are not set up on this server.
    pub available: bool,
}

#[derive(Deserialize)]
pub struct PurchaseInput {
    /// `mtn` or `orange`.
    pub channel: String,
    /// The number that pays, as the seller typed it.
    pub phone: String,
    /// The pack the seller saw and chose. Refused if no pack has these numbers any more.
    #[serde(flatten)]
    pub pack: Pack,
}

/// A purchase as the seller sees it.
#[derive(FromRow, Serialize)]
pub struct Purchase {
    pub id: String,
    /// `pending`, `processing`, `paid`, `failed` or `expired`.
    pub status: String,
    pub slots: i32,
    pub days: i32,
    pub amount: i32,
    pub created_at: String,
    pub ends_at: Option<String>,
}

/// A purchase with what the service needs to settle it.
#[derive(FromRow)]
pub struct PurchaseRow {
    pub id: String,
    pub reference: String,
    pub amount: i32,
    /// Notch Pay's own reference, once the payment was created there.
    pub provider_ref: Option<String>,
    /// True when it is time to ask Notch Pay again (never asked, or not for a while).
    pub check_due: bool,
}

#[derive(FromRow, Serialize)]
pub struct AdminPurchase {
    pub id: String,
    pub seller_name: String,
    pub phone_last3: Option<String>,
    pub channel: String,
    pub amount: i32,
    pub status: String,
    pub created_at: String,
    pub paid_at: Option<String>,
    pub ends_at: Option<String>,
}

#[derive(Serialize)]
pub struct AdminBundles {
    /// Sum of the confirmed payments, whole XAF (what sellers paid, before Notch Pay's fee).
    pub confirmed_total: i64,
    /// Bundles that are still running.
    pub active: i64,
    pub purchases: Vec<AdminPurchase>,
}
