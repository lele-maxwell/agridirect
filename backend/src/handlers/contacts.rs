//! Buyer contact requests and the logs that sellers and admins read.

use axum::{
    Json,
    extract::{State, rejection::JsonRejection},
};

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::contact::{AdminRequest, ContactInput, ContactReply, SellerRequest},
    services::contacts as service,
    state::AppState,
};

/// `POST /api/v1/contact-requests`: log a Call or WhatsApp tap and get the seller's number.
pub async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<ContactInput>, JsonRejection>,
) -> Result<Json<ContactReply>, ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::request(db, &user, input).await?))
}

/// `GET /api/v1/me/requests`: who contacted this seller.
pub async fn mine(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Vec<SellerRequest>>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::for_seller(db, &user).await?))
}

/// `GET /api/v1/admin/requests`: every contact request (admins only).
pub async fn all(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Vec<AdminRequest>>, ApiError> {
    if !user.has_role("admin") {
        return Err(ApiError::Forbidden);
    }
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::for_admin(db, &user).await?))
}
