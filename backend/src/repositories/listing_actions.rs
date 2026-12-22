//! SQL for pausing, resuming, selling out, renewing and deleting a seller's own listing.

use sqlx::PgPool;

use super::listing_space::{limit_of, live_of, lock};

/// What a seller can do to a listing they already have live.
#[derive(Clone, Copy, Debug, PartialEq, Eq, serde::Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Action {
    Pause,
    Resume,
    Sold,
    Renew,
    /// "Yes, I still have it": a live listing counts as updated today.
    Confirm,
}

/// Moves the listing to its new state, only from a state that allows it. False if the listing is
/// not the owner's or is in another state. A renewed listing gets 30 days from today, or keeps
/// its own date when that is later, and counts as updated now. Resume and Renew also need a free live
/// place: after a bundle ended, a seller may have more listings than places.
pub async fn apply(
    db: &PgPool,
    owner: &str,
    id: &str,
    action: Action,
) -> Result<bool, sqlx::Error> {
    let room = format!("{} < {}", live_of("$1::uuid"), limit_of("$1::uuid"));
    let (set, from, also) = match action {
        Action::Pause => ("status = 'paused'", "'active'", "true".to_string()),
        // A paused listing whose date has passed cannot just reappear: it must be renewed.
        Action::Resume => (
            "status = 'active'",
            "'paused'",
            format!("available_until >= current_date AND {room}"),
        ),
        Action::Sold => ("status = 'sold'", "'active', 'paused'", "true".to_string()),
        Action::Confirm => ("last_confirmed_at = now()", "'active'", "true".to_string()),
        Action::Renew => (
            "status = 'active', last_confirmed_at = now(),
             available_until = GREATEST(available_until, current_date + 30)",
            "'active', 'paused', 'sold', 'expired'",
            // Renewing a live listing takes no new place.
            format!("(status = 'active' OR {room})"),
        ),
    };
    let mut tx = db.begin().await?;
    lock(&mut tx, owner).await?;
    let rows = sqlx::query(&format!(
        "UPDATE listings SET {set}, paused_for_space = false, updated_at = now()
         WHERE owner_id = $1::uuid AND id = $2::uuid AND status IN ({from}) AND {also}"
    ))
    .bind(owner)
    .bind(id)
    .execute(&mut *tx)
    .await?
    .rows_affected();
    tx.commit().await?;
    Ok(rows > 0)
}

/// Deletes the owner's listing (its photo rows go with it). False if there is none.
pub async fn delete(db: &PgPool, owner: &str, id: &str) -> Result<bool, sqlx::Error> {
    let rows = sqlx::query("DELETE FROM listings WHERE owner_id = $1::uuid AND id = $2::uuid")
        .bind(owner)
        .bind(id)
        .execute(db)
        .await?
        .rows_affected();
    Ok(rows > 0)
}

#[cfg(test)]
mod tests {
    use super::Action;

    #[test]
    fn actions_are_read_from_plain_words() {
        let a: Action = serde_json::from_str("\"pause\"").unwrap();
        assert_eq!(a, Action::Pause);
        assert_eq!(
            serde_json::from_str::<Action>("\"sold\"").unwrap(),
            Action::Sold
        );
        assert_eq!(
            serde_json::from_str::<Action>("\"confirm\"").unwrap(),
            Action::Confirm
        );
        assert!(serde_json::from_str::<Action>("\"delete\"").is_err());
    }
}
