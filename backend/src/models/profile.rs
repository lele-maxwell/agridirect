//! A person's profile as the API returns it.

use serde::Serialize;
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
}

/// `GET /api/v1/me`: who the token says you are, and your profile if you have one yet.
#[derive(Serialize)]
pub struct Me {
    pub id: String,
    pub phone: String,
    pub roles: Vec<String>,
    pub profile: Option<Profile>,
}
