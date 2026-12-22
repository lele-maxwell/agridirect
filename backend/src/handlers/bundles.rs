//! Bundles: the offer, buying one, following the purchase, and Notch Pay's webhook.

use axum::{
    Json,
    body::Bytes,
    extract::{Path, State, rejection::JsonRejection},
    http::{HeaderMap, StatusCode},
};

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::bundle::{AdminBundles, Offer, Purchase, PurchaseInput},
    services::bundles as service,
    state::AppState,
};

/// `GET /api/v1/bundles/offer`
pub async fn offer(State(state): State<AppState>, user: AuthUser) -> Result<Json<Offer>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        service::offer(db, state.payments.as_deref(), &user).await?,
    ))
}

/// `POST /api/v1/bundles/purchases`
pub async fn start(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<PurchaseInput>, JsonRejection>,
) -> Result<(StatusCode, Json<Purchase>), ApiError> {
    let Json(input) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    let p = service::start(db, state.payments.as_deref(), &user, input).await?;
    Ok((StatusCode::CREATED, Json(p)))
}

/// `GET /api/v1/bundles/purchases/{id}`
pub async fn status(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<Json<Purchase>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        service::status(db, state.payments.as_deref(), &user, &id).await?,
    ))
}

/// `POST /api/v1/webhooks/notchpay`: no sign-in; the signature is the proof. Answers at once and
/// checks the payment with Notch Pay in the background.
pub async fn webhook(
    State(state): State<AppState>,
    headers: HeaderMap,
    body: Bytes,
) -> Result<StatusCode, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    let signature = headers
        .get("x-notch-signature")
        .and_then(|v| v.to_str().ok());
    if let Some(provider_ref) =
        service::webhook(db, state.payments.as_deref(), &body, signature).await?
        && let Some(pay) = state.payments.clone()
    {
        let db = db.clone();
        tokio::spawn(async move { service::settle(&db, &pay, &provider_ref).await });
    }
    Ok(StatusCode::OK)
}

/// `GET /api/v1/admin/bundles`
pub async fn admin_list(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<AdminBundles>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::admin_list(db, &user).await?))
}
