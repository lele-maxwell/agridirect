//! A seller's own listings (every status) and the admin's view of listings waiting for review.
//! Sellers type each text once, so it is stored for both languages and shown the same.

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

use crate::models::listing::Photo;

/// What a seller sends to create or change a listing. The owner, town and region come from the
/// token and the profile, never from here.
#[derive(Deserialize)]
pub struct ListingInput {
    /// A category slug, for example `cocoa`.
    pub category: String,
    pub title: String,
    #[serde(default)]
    pub description: String,
    pub quantity: f64,
    /// `kg`, `tonne`, `bag`, `crate` or `bunch`.
    pub unit: String,
    pub min_order_qty: f64,
    /// XAF per unit; left out means "ask the seller".
    pub price: Option<f64>,
    /// `YYYY-MM-DD`.
    pub available_until: String,
    /// Made up by the app for a new listing and sent on every try, so a retry after a lost
    /// answer finds the listing instead of making a second one.
    #[serde(default)]
    pub client_key: Option<String>,
}

#[derive(FromRow, Serialize)]
pub struct MyListing {
    pub id: String,
    pub category: String,
    pub title: String,
    pub description: String,
    pub quantity: f64,
    pub unit: String,
    pub min_order_qty: f64,
    pub price: Option<f64>,
    pub available_until: String,
    /// `draft`, `pending_review`, `active`, `paused`, `sold`, `rejected` or `expired`.
    pub status: String,
    /// Paused by us because a bundle ended, not by the seller.
    pub paused_for_space: bool,
    /// A live listing not confirmed for a while: its seller is asked "still available?".
    pub needs_confirmation: bool,
    /// The team asked the seller to confirm this listing (shown in the app).
    pub team_reminded: bool,
    pub updated_at: String,
    /// How many times buyers opened this listing.
    pub views: i32,
    /// How many Call or WhatsApp taps this listing has had.
    pub contact_taps: i64,
    #[sqlx(skip)]
    pub photos: Vec<Photo>,
}

/// One listing in the admin review list.
#[derive(FromRow, Serialize)]
pub struct ListingReview {
    pub id: String,
    pub title: String,
    pub description: String,
    pub seller_name: String,
    pub category: String,
    pub quantity: f64,
    pub unit: String,
    pub min_order_qty: f64,
    pub price: Option<f64>,
    pub town: String,
    pub available_until: String,
    pub status: String,
    pub created_at: String,
    #[sqlx(skip)]
    pub photos: Vec<Photo>,
}

/// How many free listing spaces a seller has, and how many are used.
#[derive(Serialize)]
pub struct Quota {
    pub limit: i32,
    pub used: i64,
    pub left: i64,
    /// When the last running bundle ends, if the seller has one.
    pub bundle_until: Option<String>,
}
