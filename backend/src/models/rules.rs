//! The numbers the team can change.

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

use super::bundle::Pack;

#[derive(FromRow, Serialize, Deserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub struct Rules {
    /// Listings a seller may have without a bundle.
    pub free_listings: i32,
    /// Days after which a live listing asks "still available?".
    pub reminder_days: i32,
    /// How many days one bundle lasts.
    pub bundle_days: i32,
}

/// The admin's form: the numbers and the bundle packs, saved together.
#[derive(Serialize, Deserialize, Debug)]
pub struct RulesForm {
    #[serde(flatten)]
    pub rules: Rules,
    /// Smallest pack first.
    pub packs: Vec<Pack>,
}
