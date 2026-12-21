//! Indicative market prices typed in by the team.

use serde::{Deserialize, Serialize};
use sqlx::FromRow;

use super::catalog::Names;

/// One category with its price, if the team has set one.
#[derive(FromRow)]
pub struct PriceRow {
    pub slug: String,
    pub name_en: String,
    pub name_fr: String,
    pub price: Option<i32>,
    pub unit: Option<String>,
    pub market: Option<String>,
    pub previous_price: Option<i32>,
    pub updated_at: Option<String>,
}

#[derive(Serialize)]
pub struct Price {
    pub slug: String,
    pub name: Names,
    pub price: Option<i32>,
    pub unit: Option<String>,
    pub market: Option<String>,
    /// The price before the last change, for the "Change" column.
    pub previous_price: Option<i32>,
    pub updated_at: Option<String>,
}

impl From<PriceRow> for Price {
    fn from(r: PriceRow) -> Self {
        Self {
            slug: r.slug,
            name: Names {
                en: r.name_en,
                fr: r.name_fr,
            },
            price: r.price,
            unit: r.unit,
            market: r.market,
            previous_price: r.previous_price,
            updated_at: r.updated_at,
        }
    }
}

/// What the admin sends: a price (or null to clear it), its unit and the market.
#[derive(Deserialize)]
pub struct PriceInput {
    pub price: Option<i64>,
    #[serde(default)]
    pub unit: String,
    #[serde(default)]
    pub market: String,
}
