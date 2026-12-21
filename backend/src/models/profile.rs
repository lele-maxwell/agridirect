//! A person's profile as the API returns it.

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

/// What a cooperative or farmer group tells us so the team can check it. Private: only the seller
/// and the admins ever receive it.
#[derive(Clone, Debug, FromRow, Serialize, Deserialize, PartialEq, Eq)]
pub struct CooperativeInput {
    /// `president`, `secretary`, `manager` or `treasurer`.
    pub contact_role: String,
    /// `scoops`, `coop_ca`, `gic` or `union`.
    pub org_type: String,
    pub registration_number: String,
    pub year_registered: i32,
    pub members: i32,
    pub head_office: String,
}

/// One cooperative's details with the id they belong to (for the admin list).
#[derive(FromRow)]
pub struct CooperativeRow {
    pub profile_id: String,
    #[sqlx(flatten)]
    pub details: CooperativeInput,
    pub has_certificate: bool,
}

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
    /// A cooperative's own details, so they can edit them.
    #[sqlx(skip)]
    pub cooperative: Option<CooperativeInput>,
    /// The file name of the profile photo (the address below is made from it).
    #[serde(skip_serializing)]
    pub photo_key: Option<String>,
    #[sqlx(skip)]
    pub photo_url: Option<String>,
    /// A cooperative has sent its certificate photo (the seller never gets it back).
    #[sqlx(skip)]
    pub has_certificate: bool,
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
#[derive(Clone, Deserialize)]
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
    /// Required for a cooperative, refused for a farmer.
    #[serde(default)]
    pub cooperative: Option<CooperativeInput>,
}

/// What an approved seller sends to change the shop name or the place. A real change sends the
/// account back to the team for a check.
#[derive(Deserialize)]
pub struct ShopInput {
    pub display_name: String,
    /// A region slug, for example `west`.
    pub region: String,
    pub town: String,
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
    /// A cooperative's papers, for the admin's check.
    #[sqlx(skip)]
    pub cooperative: Option<CooperativeInput>,
    #[sqlx(skip)]
    pub has_certificate: bool,
}

/// `POST /api/v1/admin/sellers/{id}/changes` and `/reject`: why.
#[derive(Deserialize)]
pub struct Reason {
    pub reason: String,
}
