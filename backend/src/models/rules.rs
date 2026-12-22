//! The numbers the team can change.

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(FromRow, Serialize, Deserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub struct Rules {
    /// Listings a seller may have without a bundle.
    pub free_listings: i32,
    /// Days after which a live listing asks "still available?".
    pub reminder_days: i32,
    /// Extra listings one bundle gives.
    pub bundle_slots: i32,
    /// What one bundle costs, whole XAF.
    pub bundle_price: i32,
    /// How many days one bundle lasts.
    pub bundle_days: i32,
}
