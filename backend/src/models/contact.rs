//! Buyer contact requests: what a buyer sends, what they get back, and how sellers and admins
//! see the log.

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Deserialize)]
pub struct ContactInput {
    /// The produce being asked about (a listing page) ...
    #[serde(default)]
    pub listing_id: Option<String>,
    /// ... or the seller (the seller's page), when no single listing is meant.
    #[serde(default)]
    pub seller_id: Option<String>,
    /// `call` or `whatsapp`.
    pub channel: String,
    /// Needed only the first time, when the person has no profile yet.
    #[serde(default)]
    pub buyer_name: Option<String>,
}

/// The answer to a logged request: the only place a seller's number is ever sent.
#[derive(Serialize)]
pub struct ContactReply {
    pub id: String,
    pub channel: String,
    pub seller_name: String,
    pub seller_phone: String,
    pub buyer_name: String,
}

/// One line of a seller's log. No buyer phone number.
#[derive(FromRow, Serialize)]
pub struct SellerRequest {
    pub id: String,
    pub channel: String,
    pub buyer_name: String,
    pub listing_title: Option<String>,
    pub created_at: String,
}

/// One line of the admin log.
#[derive(FromRow, Serialize)]
pub struct AdminRequest {
    pub id: String,
    pub channel: String,
    pub buyer_name: String,
    pub buyer_phone: String,
    pub seller_name: String,
    pub listing_title: Option<String>,
    pub created_at: String,
}

/// What the service needs to know about a listing a buyer wants to contact about.
#[derive(FromRow)]
pub struct Contactable {
    pub seller_id: String,
    pub seller_name: String,
    pub seller_phone: String,
}
