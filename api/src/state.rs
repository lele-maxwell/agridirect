//! What every handler can reach: for now only the database pool.

use sqlx::PgPool;

#[derive(Clone, Default)]
pub struct AppState {
    /// `None` when the API runs without a database (CI smoke test).
    pub db: Option<PgPool>,
}
