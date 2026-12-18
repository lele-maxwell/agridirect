//! SQL for the admin's overview numbers.

use sqlx::PgPool;

use crate::models::admin::Overview;

use super::my_listings::REMINDER_DAYS;

/// One row of counts. Demo sellers (and their listings) are never counted.
pub async fn counts(db: &PgPool) -> Result<Overview, sqlx::Error> {
    sqlx::query_as::<_, Overview>(&format!(
        "WITH live AS (
             SELECT l.id, l.last_confirmed_at
             FROM listings l
             JOIN seller_profiles s ON s.profile_id = l.owner_id
             JOIN profiles p ON p.id = l.owner_id
             WHERE l.status = 'active' AND l.available_until >= current_date
               AND p.account_status = 'active' AND NOT s.is_demo AND NOT l.is_demo
         )
         SELECT
           (SELECT count(*) FROM profiles p JOIN seller_profiles s ON s.profile_id = p.id
             WHERE p.role = 'farmer' AND p.account_status = 'active' AND NOT s.is_demo) AS farmers,
           (SELECT count(*) FROM profiles p JOIN seller_profiles s ON s.profile_id = p.id
             WHERE p.role = 'cooperative' AND p.account_status = 'active' AND NOT s.is_demo) AS cooperatives,
           (SELECT count(*) FROM profiles WHERE role = 'buyer' AND account_status = 'active') AS buyers,
           (SELECT count(*) FROM live) AS live_listings,
           (SELECT count(*) FROM profiles p JOIN seller_profiles s ON s.profile_id = p.id
             WHERE p.role IN ('farmer', 'cooperative') AND p.account_status = 'pending'
               AND NOT s.is_demo) AS sellers_to_review,
           (SELECT count(*) FROM listings l JOIN seller_profiles s ON s.profile_id = l.owner_id
             WHERE l.status = 'pending_review' AND NOT s.is_demo AND NOT l.is_demo) AS listings_to_review,
           (SELECT count(DISTINCT listing_id) FROM reports WHERE status = 'open') AS open_reports,
           (SELECT count(*) FROM live
             WHERE last_confirmed_at < now() - make_interval(days => {REMINDER_DAYS})) AS stale_listings"
    ))
    .fetch_one(db)
    .await
}
