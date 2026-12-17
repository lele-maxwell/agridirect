//! Saving an activity entry for an admin decision made in another service.

use sqlx::PgPool;

use crate::{auth::AuthUser, repositories::audit};

/// The decision already happened, so a failure here is written to the log, not returned.
pub async fn note(
    db: &PgPool,
    user: &AuthUser,
    action: &str,
    entity_type: &str,
    entity_id: &str,
    detail: Option<&str>,
) {
    if let Err(e) = audit::record(
        db,
        &user.id,
        &user.phone,
        action,
        entity_type,
        entity_id,
        detail,
    )
    .await
    {
        tracing::error!(error = %e, action, entity_id, "could not save an activity entry");
    }
}
