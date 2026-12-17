//! A person's profile as the API returns it.

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(FromRow, Serialize)]
pub struct Profile {
    /// `farmer`, `cooperative`, `buyer` or `admin`.
    pub role: String,
    pub full_name: String,
    pub town: Option<String>,
    pub region: Option<String>,
    /// `en` or `fr`.
    pub language: String,
    /// `pending`, `active`, `rejected` or `suspended`.
    pub account_status: String,
    /// The shop name buyers see (sellers only).
    pub display_name: Option<String>,
    /// What the team asked the seller to fix, or why the account was not approved.
    pub review_note: Option<String>,
}

/// `GET /api/v1/me`: who the token says you are, and your profile if you have one yet.
#[derive(Serialize)]
pub struct Me {
    pub id: String,
    pub phone: String,
    pub roles: Vec<String>,
    pub profile: Option<Profile>,
}

/// `POST /api/v1/me/registration`: what a new seller tells us. Who they are (id, phone) comes
/// from the token, never from here.
#[derive(Deserialize)]
pub struct Registration {
    /// `farmer` or `cooperative`.
    pub kind: String,
    /// The person's own name (for a cooperative: the contact person).
    pub full_name: String,
    /// The name buyers see on the shop: the farm or the cooperative.
    pub display_name: String,
    /// A region slug, for example `west`.
    pub region: String,
    pub town: String,
    /// `en` or `fr`.
    pub language: String,
}

/// One seller in the admin review list. The phone is for the AgriDirect team only.
#[derive(FromRow, Serialize)]
pub struct SellerReview {
    pub id: String,
    pub kind: String,
    pub full_name: String,
    pub display_name: String,
    pub phone: String,
    pub region: Option<String>,
    pub town: Option<String>,
    pub account_status: String,
    pub review_note: Option<String>,
    pub created_at: String,
}

/// `POST /api/v1/admin/sellers/{id}/changes` and `/reject`: why.
#[derive(Deserialize)]
pub struct Reason {
    pub reason: String,
}
