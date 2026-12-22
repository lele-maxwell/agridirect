//! The market prices table: what everyone reads, and what the admin types in.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::prices::{NewProduct, Price, PriceBatch, PriceRow},
    repositories::market_prices::{self as repo, Saved},
    services::{audit, catalog, profiles::require_admin},
};

const UNITS: [&str; 5] = ["kg", "tonne", "bag", "crate", "bunch"];
const MAX_PRICE: i64 = 100_000_000;

/// How many published prices the trend line shows, and how many days "Lowest" looks back.
const TREND_POINTS: usize = 12;
const LOWEST_DAYS: f64 = 30.0;

/// From a produce's published prices (oldest first, with their age in days) and its current price:
/// the lowest price of the last 30 days (the current one counts) and the last few prices for the trend.
pub fn summarise(points: &[(i32, f64)], current: Option<i32>) -> (Option<i32>, Vec<i32>) {
    let lowest = points
        .iter()
        .filter(|(_, age)| *age <= LOWEST_DAYS)
        .map(|(price, _)| *price)
        .chain(current)
        .min();
    let skip = points.len().saturating_sub(TREND_POINTS);
    let trend = points.iter().skip(skip).map(|(price, _)| *price).collect();
    (lowest, trend)
}

fn with_history(rows: Vec<PriceRow>, points: &[repo::Point]) -> Vec<Price> {
    rows.into_iter()
        .map(|r| {
            let mine: Vec<(i32, f64)> = points
                .iter()
                .filter(|p| p.slug == r.slug)
                .map(|p| (p.price, p.age_days))
                .collect();
            let (lowest, trend) = summarise(&mine, r.price);
            let mut price = Price::from(r);
            price.lowest = lowest;
            price.trend = trend;
            price
        })
        .collect()
}

pub async fn public(db: &PgPool) -> Result<Vec<Price>, ApiError> {
    let rows = repo::public(db).await?;
    Ok(with_history(rows, &repo::history(db).await?))
}

pub async fn for_admin(db: &PgPool, user: &AuthUser) -> Result<Vec<Price>, ApiError> {
    require_admin(user)?;
    let rows = repo::all(db).await?;
    Ok(with_history(rows, &repo::history(db).await?))
}

/// A checked price row: whole XAF above 0, a unit from the fixed list, a short market name.
pub fn check(price: i64, unit: &str, market: &str) -> Result<(i32, String), ApiError> {
    let market = market.trim().to_string();
    if !(1..=MAX_PRICE).contains(&price) {
        return Err(ApiError::BadRequest("invalid_price"));
    }
    if !UNITS.contains(&unit) {
        return Err(ApiError::BadRequest("invalid_unit"));
    }
    if !(2..=60).contains(&market.chars().count()) || market.chars().any(char::is_control) {
        return Err(ApiError::BadRequest("invalid_market"));
    }
    Ok((price as i32, market))
}

/// Where the prices come from: 2 to 80 characters.
pub fn check_source(source: &str) -> Result<String, ApiError> {
    let source = source.trim().to_string();
    if !(2..=80).contains(&source.chars().count()) || source.chars().any(char::is_control) {
        return Err(ApiError::BadRequest("invalid_source"));
    }
    Ok(source)
}

/// Publishes the prices the admin changed. Every row is checked before any is saved.
pub async fn publish(db: &PgPool, user: &AuthUser, batch: PriceBatch) -> Result<(), ApiError> {
    require_admin(user)?;
    let source = check_source(&batch.source)?;
    if batch.items.is_empty() || batch.items.len() > 100 {
        return Err(ApiError::BadRequest("invalid_items"));
    }
    let mut rows = Vec::new();
    for item in &batch.items {
        let (price, market) = check(item.price, &item.unit, &item.market)?;
        rows.push((item.slug.as_str(), price, item.unit.as_str(), market));
    }
    for (slug, price, unit, market) in rows {
        match repo::save(db, slug, price, unit, &market, &source).await? {
            Saved::Yes(id) => audit::note(db, user, "price_set", "price", &id, None).await,
            Saved::NotFound => return Err(ApiError::NotFound),
        }
    }
    Ok(())
}

/// Adds a new product (a category) and its first price in one go.
pub async fn add_product(db: &PgPool, user: &AuthUser, input: NewProduct) -> Result<(), ApiError> {
    require_admin(user)?;
    let source = check_source(&input.source)?;
    let (price, market) = check(input.price, &input.unit, &input.market)?;
    let slug = catalog::add_category_named(db, user, &input.name).await?;
    match repo::save(db, &slug, price, &input.unit, &market, &source).await? {
        Saved::Yes(id) => audit::note(db, user, "price_set", "price", &id, None).await,
        Saved::NotFound => return Err(ApiError::NotFound),
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lowest_looks_back_30_days_and_counts_the_current_price() {
        let points = [(900, 60.0), (700, 40.0), (800, 20.0), (850, 3.0)];
        assert_eq!(summarise(&points, Some(850)).0, Some(800));
        assert_eq!(summarise(&points, Some(600)).0, Some(600));
        assert_eq!(summarise(&[], Some(500)).0, Some(500));
        assert_eq!(summarise(&[], None).0, None);
        // an old price outside 30 days is not the lowest
        assert_eq!(summarise(&[(100, 50.0)], Some(500)).0, Some(500));
    }

    #[test]
    fn the_trend_is_the_last_twelve_prices_oldest_first() {
        let points: Vec<(i32, f64)> = (1..=15).map(|i| (i * 10, 15.0 - f64::from(i))).collect();
        let (_, trend) = summarise(&points, Some(150));
        assert_eq!(trend.len(), 12);
        assert_eq!(trend.first(), Some(&40));
        assert_eq!(trend.last(), Some(&150));
        assert!(summarise(&[], Some(5)).1.is_empty());
    }

    #[test]
    fn a_good_row_passes() {
        let (p, m) = check(450, "kg", " Mbouda market ").unwrap();
        assert_eq!((p, m.as_str()), (450, "Mbouda market"));
    }

    #[test]
    fn bad_values_are_refused() {
        assert!(check(0, "kg", "Mbouda").is_err());
        assert!(check(-5, "kg", "Mbouda").is_err());
        assert!(check(MAX_PRICE + 1, "kg", "Mbouda").is_err());
        assert!(check(100, "pound", "Mbouda").is_err());
        assert!(check(100, "kg", "M").is_err());
        assert!(check(100, "kg", "Bad\nname").is_err());
    }

    #[test]
    fn the_source_is_short_text() {
        assert_eq!(
            check_source(" Ministry survey ").unwrap(),
            "Ministry survey"
        );
        assert!(check_source("x").is_err());
        assert!(check_source(&"x".repeat(81)).is_err());
    }
}
