//! What every handler can reach: the database pool and the token checker.

use std::sync::Arc;

use sqlx::PgPool;

use crate::{
    auth::Verifier, notchpay::NotchPay, services::device_sessions::Device, storage::Storage,
};

#[derive(Clone, Default)]
pub struct AppState {
    /// `None` when the API runs without a database (CI smoke test).
    pub db: Option<PgPool>,
    /// `None` when Keycloak is not configured: every signed-in route then answers 401.
    pub auth: Option<Arc<Verifier>>,
    /// `None` when photo storage is not configured: photos are then left out and cannot be added.
    pub storage: Option<Arc<Storage>>,
    /// `None` when `DEVICE_TOKEN_KEY` or Keycloak is not set: device sign-in answers 503.
    pub device: Option<Arc<Device>>,
    /// `None` when the Notch Pay keys are not set: bundles cannot be bought.
    pub payments: Option<Arc<NotchPay>>,
}
