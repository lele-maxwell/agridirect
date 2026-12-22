//! SQL for the market prices.

use sqlx::PgPool;

use crate::models::prices::PriceRow;

const SELECT: &str = "SELECT c.slug, c.name_en, c.name_fr, m.price, m.unit, m.market,
        m.previous_price, m.updated_at::text AS updated_at, m.source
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

/// Sets or changes one price. A changed price keeps the old one as `previous_price`.
pub async fn save(
    db: &PgPool,
    slug: &str,
    price: i32,
    unit: &str,
    market: &str,
    source: &str,
) -> Result<Saved, sqlx::Error> {
    let id: Option<String> =
        sqlx::query_scalar("SELECT id::text FROM produce_categories WHERE slug = $1")
            .bind(slug)
            .fetch_optional(db)
            .await?;
    let Some(id) = id else {
        return Ok(Saved::NotFound);
    };
    // A price that differs from the last one on record becomes a new point of the history.
    let last: Option<i32> = sqlx::query_scalar(
        "SELECT price FROM market_price_history WHERE category_id = $1::uuid
         ORDER BY recorded_at DESC LIMIT 1",
    )
    .bind(&id)
    .fetch_optional(db)
    .await?;
    if last != Some(price) {
        sqlx::query("INSERT INTO market_price_history (category_id, price) VALUES ($1::uuid, $2)")
            .bind(&id)
            .bind(price)
            .execute(db)
            .await?;
    }
    sqlx::query(
        "INSERT INTO market_prices (category_id, price, unit, market, source)
         VALUES ($1::uuid, $2, $3, $4, $5)
         ON CONFLICT (category_id) DO UPDATE SET
            previous_price = CASE WHEN market_prices.price <> EXCLUDED.price
                                  THEN market_prices.price ELSE market_prices.previous_price END,
            price = EXCLUDED.price, unit = EXCLUDED.unit, market = EXCLUDED.market,
            source = EXCLUDED.source, updated_at = now()",
    )
    .bind(&id)
    .bind(price)
    .bind(unit)
    .bind(market)
    .bind(source)
    .execute(db)
    .await?;
    Ok(Saved::Yes(id))
}

/// One published price: which produce, how much, and how many days ago.
#[derive(sqlx::FromRow)]
pub struct Point {
    pub slug: String,
    pub price: i32,
    pub age_days: f64,
}

/// The prices published in the last 90 days, oldest first.
pub async fn history(db: &PgPool) -> Result<Vec<Point>, sqlx::Error> {
    sqlx::query_as::<_, Point>(
        "SELECT c.slug, h.price, (extract(epoch FROM now() - h.recorded_at) / 86400)::float8 AS age_days
         FROM market_price_history h JOIN produce_categories c ON c.id = h.category_id
         WHERE h.recorded_at > now() - interval '90 days'
         ORDER BY h.recorded_at",
    )
    .fetch_all(db)
    .await
}
