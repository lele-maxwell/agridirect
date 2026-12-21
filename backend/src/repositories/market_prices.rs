//! SQL for the market prices.

use sqlx::PgPool;

use crate::models::prices::PriceRow;

const SELECT: &str = "SELECT c.slug, c.name_en, c.name_fr, m.price, m.unit, m.market,
        m.previous_price, m.updated_at::text AS updated_at
     FROM produce_categories c LEFT JOIN market_prices m ON m.category_id = c.id";

/// Every category with its price or none, for the admin.
pub async fn all(db: &PgPool) -> Result<Vec<PriceRow>, sqlx::Error> {
    sqlx::query_as::<_, PriceRow>(&format!("{SELECT} ORDER BY c.sort_order, c.created_at"))
        .fetch_all(db)
        .await
}

/// Only the prices that are set, for categories that are on, for everyone.
pub async fn public(db: &PgPool) -> Result<Vec<PriceRow>, sqlx::Error> {
    sqlx::query_as::<_, PriceRow>(&format!(
        "{SELECT} WHERE m.price IS NOT NULL AND c.active ORDER BY c.sort_order, c.created_at"
    ))
    .fetch_all(db)
    .await
}

pub enum Saved {
    /// Done; carries the category id for the activity log.
    Yes(String),
    NotFound,
}

/// Sets, changes or (with None) clears one price. A changed price keeps the old one as `previous_price`.
pub async fn save(
    db: &PgPool,
    slug: &str,
    price: Option<i32>,
    unit: &str,
    market: &str,
) -> Result<Saved, sqlx::Error> {
    let id: Option<String> =
        sqlx::query_scalar("SELECT id::text FROM produce_categories WHERE slug = $1")
            .bind(slug)
            .fetch_optional(db)
            .await?;
    let Some(id) = id else {
        return Ok(Saved::NotFound);
    };
    match price {
        None => {
            sqlx::query("DELETE FROM market_prices WHERE category_id = $1::uuid")
                .bind(&id)
                .execute(db)
                .await?;
        }
        Some(price) => {
            sqlx::query(
                "INSERT INTO market_prices (category_id, price, unit, market)
                 VALUES ($1::uuid, $2, $3, $4)
                 ON CONFLICT (category_id) DO UPDATE SET
                    previous_price = CASE WHEN market_prices.price <> EXCLUDED.price
                                          THEN market_prices.price ELSE market_prices.previous_price END,
                    price = EXCLUDED.price, unit = EXCLUDED.unit, market = EXCLUDED.market,
                    updated_at = now()",
            )
            .bind(&id)
            .bind(price)
            .bind(unit)
            .bind(market)
            .execute(db)
            .await?;
        }
    }
    Ok(Saved::Yes(id))
}
