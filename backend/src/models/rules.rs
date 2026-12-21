//! The numbers the team can change.

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(FromRow, Serialize, Deserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub struct Rules {
    /// Listings a seller may have without a bundle.
    pub free_listings: i32,
    /// Days after which a live listing asks "still available?".
    pub reminder_days: i32,
}
