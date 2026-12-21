//! The market prices table: what everyone reads, and what the admin types in.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::prices::{Price, PriceInput},
    repositories::market_prices::{self as repo, Saved},
    services::{audit, profiles::require_admin},
};

const UNITS: [&str; 5] = ["kg", "tonne", "bag", "crate", "bunch"];
const MAX_PRICE: i64 = 100_000_000;

pub async fn public(db: &PgPool) -> Result<Vec<Price>, ApiError> {
    Ok(repo::public(db)
        .await?
        .into_iter()
        .map(Into::into)
        .collect())
}

pub async fn for_admin(db: &PgPool, user: &AuthUser) -> Result<Vec<Price>, ApiError> {
    require_admin(user)?;
    Ok(repo::all(db).await?.into_iter().map(Into::into).collect())
}

/// A checked price: whole XAF above 0, or None to clear; the unit from the fixed list; a short market name.
pub fn check(input: &PriceInput) -> Result<(Option<i32>, String, String), ApiError> {
    let market = input.market.trim().to_string();
    let Some(price) = input.price else {
        return Ok((None, String::new(), String::new()));
    };
    if !(1..=MAX_PRICE).contains(&price) {
        return Err(ApiError::BadRequest("invalid_price"));
    }
    if !UNITS.contains(&input.unit.as_str()) {
        return Err(ApiError::BadRequest("invalid_unit"));
    }
    if !(2..=60).contains(&market.chars().count()) || market.chars().any(char::is_control) {
        return Err(ApiError::BadRequest("invalid_market"));
    }
    Ok((Some(price as i32), input.unit.clone(), market))
}

pub async fn save(
    db: &PgPool,
    user: &AuthUser,
    slug: &str,
    input: PriceInput,
) -> Result<(), ApiError> {
    require_admin(user)?;
    let (price, unit, market) = check(&input)?;
    match repo::save(db, slug, price, &unit, &market).await? {
        Saved::Yes(id) => {
            let action = if price.is_some() {
                "price_set"
            } else {
                "price_clear"
            };
            audit::note(db, user, action, "price", &id, None).await;
            Ok(())
        }
        Saved::NotFound => Err(ApiError::NotFound),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn input(price: Option<i64>, unit: &str, market: &str) -> PriceInput {
        PriceInput {
            price,
            unit: unit.into(),
            market: market.into(),
        }
    }

    #[test]
    fn a_good_price_passes() {
        let (p, u, m) = check(&input(Some(450), "kg", " Mbouda market ")).unwrap();
        assert_eq!(
            (p, u.as_str(), m.as_str()),
            (Some(450), "kg", "Mbouda market")
        );
    }

    #[test]
    fn no_price_clears() {
        assert_eq!(check(&input(None, "", "")).unwrap().0, None);
    }

    #[test]
    fn bad_values_are_refused() {
        assert!(check(&input(Some(0), "kg", "Mbouda")).is_err());
        assert!(check(&input(Some(-5), "kg", "Mbouda")).is_err());
        assert!(check(&input(Some(MAX_PRICE + 1), "kg", "Mbouda")).is_err());
        assert!(check(&input(Some(100), "pound", "Mbouda")).is_err());
        assert!(check(&input(Some(100), "kg", "M")).is_err());
        assert!(check(&input(Some(100), "kg", "Bad\nname")).is_err());
    }
}
