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
    pub source: Option<String>,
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
    /// Where the price came from.
    pub source: Option<String>,
    /// The lowest price in the last 30 days, with the current one.
    pub lowest: Option<i32>,
    /// The last published prices, oldest first, for the trend line.
    pub trend: Vec<i32>,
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
            source: r.source.filter(|s| !s.is_empty()),
            lowest: None,
            trend: Vec::new(),
        }
    }
}

/// One row of a "Publish prices" batch.
#[derive(Deserialize)]
pub struct BatchItem {
    pub slug: String,
    pub price: i64,
    pub unit: String,
    pub market: String,
}

/// The prices the admin changed, with where they come from.
#[derive(Deserialize)]
pub struct PriceBatch {
    pub source: String,
    pub items: Vec<BatchItem>,
}

/// A new product (a new category) with its first price.
#[derive(Deserialize)]
pub struct NewProduct {
    pub name: String,
    pub price: i64,
    pub unit: String,
    pub market: String,
    pub source: String,
}
