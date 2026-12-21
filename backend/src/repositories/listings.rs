//! All SQL for public listings and sellers. Every query only returns what is public:
//! an active listing, not past its date, from an active seller that an admin has verified.

use sqlx::PgPool;

use crate::models::listing::{ListingFilter, ListingRow, SellerRow, Sort};

const LISTING_SELECT: &str = "
SELECT l.id::text AS id, c.slug AS category,
       l.title_en, l.title_fr, l.description_en, l.description_fr,
       l.grade_en, l.grade_fr, l.pickup_en, l.pickup_fr,
       l.quantity::float8 AS quantity, l.unit, l.min_order_qty::float8 AS min_order_qty,
       l.bag_size_kg::float8 AS bag_size_kg, l.price::float8 AS price, l.price_unit, l.currency,
       r.slug AS region_slug, r.name_en AS region_en, r.name_fr AS region_fr, l.town,
       l.available_until::text AS available_until,
       to_char(l.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"') AS updated_at,
       l.is_demo, sp.profile_id::text AS seller_id, sp.display_name AS seller_name, p.role AS seller_role
FROM listings l
JOIN produce_categories c ON c.id = l.category_id
JOIN regions r ON r.id = l.region_id
JOIN seller_profiles sp ON sp.profile_id = l.owner_id
JOIN profiles p ON p.id = sp.profile_id
WHERE l.status = 'active' AND l.available_until >= current_date
  AND sp.verified_at IS NOT NULL AND p.account_status = 'active'";

const QUANTITY_IN_KG: &str = "l.quantity * CASE l.unit WHEN 'tonne' THEN 1000 WHEN 'bag' THEN COALESCE(l.bag_size_kg, 1) ELSE 1 END";

pub async fn find_listings(db: &PgPool, f: &ListingFilter) -> Result<Vec<ListingRow>, sqlx::Error> {
    let order = match f.sort {
        Sort::Recent => "l.updated_at DESC".to_string(),
        Sort::Quantity => format!("{QUANTITY_IN_KG} DESC"),
        Sort::Until => "l.available_until DESC".to_string(),
    };
    let sql = format!(
        "{LISTING_SELECT}
  AND ($1::text IS NULL OR c.slug = $1)
  AND ($2::text IS NULL OR r.slug = $2)
  AND ($3::text IS NULL OR p.role = $3)
  AND ($4::text IS NULL OR l.title_en ILIKE $4 OR l.title_fr ILIKE $4
       OR l.town ILIKE $4 OR sp.display_name ILIKE $4)
ORDER BY {order}, l.id
LIMIT $5"
    );
    sqlx::query_as::<_, ListingRow>(&sql)
        .bind(&f.category)
        .bind(&f.region)
        .bind(f.role)
        .bind(&f.search)
        .bind(f.limit)
        .fetch_all(db)
        .await
}

pub async fn add_view(db: &PgPool, id: &str) -> Result<(), sqlx::Error> {
    sqlx::query(
        "UPDATE listings SET view_count = view_count + 1 WHERE id = $1::uuid AND status = 'active'",
    )
    .bind(id)
    .execute(db)
    .await?;
    Ok(())
}

pub async fn find_listing(db: &PgPool, id: &str) -> Result<Option<ListingRow>, sqlx::Error> {
    let sql = format!("{LISTING_SELECT} AND l.id = $1::uuid");
    sqlx::query_as::<_, ListingRow>(&sql)
        .bind(id)
        .fetch_optional(db)
        .await
}

pub async fn find_seller_listings(
    db: &PgPool,
    seller_id: &str,
) -> Result<Vec<ListingRow>, sqlx::Error> {
    let sql =
        format!("{LISTING_SELECT} AND sp.profile_id = $1::uuid ORDER BY l.updated_at DESC, l.id");
    sqlx::query_as::<_, ListingRow>(&sql)
        .bind(seller_id)
        .fetch_all(db)
        .await
}

pub async fn find_seller(db: &PgPool, id: &str) -> Result<Option<SellerRow>, sqlx::Error> {
    sqlx::query_as::<_, SellerRow>(
        "SELECT sp.profile_id::text AS id, sp.display_name AS name, p.role,
                sp.bio_en, sp.bio_fr, p.town,
                r.slug AS region_slug, r.name_en AS region_en, r.name_fr AS region_fr,
                EXTRACT(YEAR FROM sp.created_at)::int4 AS member_since,
                sp.usual_reply_minutes, sp.is_demo, sp.photo_key,
                (SELECT count(*) FROM listings l
                  WHERE l.owner_id = sp.profile_id AND l.status = 'active'
                    AND l.available_until >= current_date) AS active_listings
         FROM seller_profiles sp
         JOIN profiles p ON p.id = sp.profile_id
         LEFT JOIN regions r ON r.id = p.region_id
         WHERE sp.profile_id = $1::uuid AND sp.verified_at IS NOT NULL AND p.account_status = 'active'",
    )
    .bind(id)
    .fetch_optional(db)
    .await
}
