//! Demo data for development: fictional sellers and listings (`seed/demo.sql`).
//! Loaded only when `SEED_DEMO_DATA=true`. Running it again changes nothing.

use sqlx::PgPool;

const DEMO_SQL: &str = include_str!("../seed/demo.sql");

pub async fn load_demo_data(db: &PgPool) -> Result<(), sqlx::Error> {
    sqlx::raw_sql(DEMO_SQL).execute(db).await?;
    tracing::info!("demo data loaded (SEED_DEMO_DATA=true)");
    Ok(())
}
