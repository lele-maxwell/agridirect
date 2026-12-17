//! A seller's profile photo (public) and a cooperative's registration certificate (private).
//! Files go straight from the phone to storage with a signed form; the API checks the file is
//! there and records its name. Only an admin ever gets a way to read a certificate.

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::profile::Me,
    repositories::seller_media as repo,
    services::{
        audit,
        listings::is_uuid,
        photos::content_type_ok,
        profiles::{self, require_admin},
    },
    storage::{MEDIA_BUCKET, PRIVATE_BUCKET, Storage, UploadForm},
};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    /// The shop's photo or logo: public.
    Photo,
    /// A cooperative's registration certificate: private.
    Certificate,
}

impl Kind {
    fn dir(self) -> &'static str {
        match self {
            Kind::Photo => "sellers",
            Kind::Certificate => "certificates",
        }
    }
    fn bucket(self) -> &'static str {
        match self {
            Kind::Photo => MEDIA_BUCKET,
            Kind::Certificate => PRIVATE_BUCKET,
        }
    }
}

/// `<dir>/<this person's id>/<32 hex>.<jpg|png|webp>`, and nothing else.
pub fn key_is_for(key: &str, kind: Kind, id: &str) -> bool {
    let Some(rest) = key.strip_prefix(&format!("{}/{id}/", kind.dir())) else {
        return false;
    };
    let Some((name, ext)) = rest.split_once('.') else {
        return false;
    };
    name.len() == 32
        && name.chars().all(|c| matches!(c, '0'..='9' | 'a'..='f'))
        && ["jpg", "png", "webp"].contains(&ext)
}

/// Who may add this kind of file: a registered seller who is not suspended (photo), or a
/// cooperative that is waiting or was rejected (certificate).
async fn allowed(db: &PgPool, user: &AuthUser, kind: Kind) -> Result<(), ApiError> {
    profiles::check_id(user)?;
    let (role, status) = repo::who(db, &user.id).await?.ok_or(ApiError::Forbidden)?;
    let ok = match kind {
        Kind::Photo => ["pending", "active", "rejected"].contains(&status.as_str()),
        Kind::Certificate => {
            role == "cooperative" && ["pending", "rejected"].contains(&status.as_str())
        }
    };
    if ok { Ok(()) } else { Err(ApiError::Forbidden) }
}

pub async fn upload_form(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
    kind: Kind,
    content_type: &str,
) -> Result<UploadForm, ApiError> {
    let store = store.ok_or(ApiError::Unavailable)?;
    let ext = content_type_ok(content_type).ok_or(ApiError::BadRequest("invalid_type"))?;
    allowed(db, user, kind).await?;
    let key = format!(
        "{}/{}/{}.{ext}",
        kind.dir(),
        user.id,
        Storage::random_name()
    );
    Ok(store.upload_form_now_in(kind.bucket(), &key, content_type))
}

/// Records an uploaded file, after checking the name is this person's and the file is there.
pub async fn record(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
    kind: Kind,
    key: &str,
) -> Result<Me, ApiError> {
    let store = store.ok_or(ApiError::Unavailable)?;
    allowed(db, user, kind).await?;
    if !key_is_for(key, kind, &user.id) {
        return Err(ApiError::BadRequest("invalid_key"));
    }
    if !store.exists_in(kind.bucket(), key).await {
        return Err(ApiError::BadRequest("photo_not_uploaded"));
    }
    match kind {
        Kind::Photo => repo::set_photo(db, &user.id, Some(key)).await?,
        Kind::Certificate => {
            if !repo::set_certificate(db, &user.id, key).await? {
                return Err(ApiError::Forbidden);
            }
        }
    }
    profiles::me(db, Some(store), user.clone()).await
}

pub async fn remove_photo(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
) -> Result<Me, ApiError> {
    allowed(db, user, Kind::Photo).await?;
    repo::set_photo(db, &user.id, None).await?;
    profiles::me(db, store, user.clone()).await
}

/// A signed address for the admin to read one seller's certificate, valid for 5 minutes. Asking
/// for it is written to the activity log.
pub async fn certificate_link(
    db: &PgPool,
    store: Option<&Storage>,
    admin: &AuthUser,
    seller_id: &str,
) -> Result<String, ApiError> {
    require_admin(admin)?;
    let store = store.ok_or(ApiError::Unavailable)?;
    if !is_uuid(seller_id) {
        return Err(ApiError::NotFound);
    }
    let key = repo::certificate_key(db, seller_id)
        .await?
        .ok_or(ApiError::NotFound)?;
    audit::note(db, admin, "certificate_view", "seller", seller_id, None).await;
    Ok(store.certificate_url(&key))
}

#[cfg(test)]
mod tests {
    use super::*;

    const ME: &str = "00000000-0000-4000-8000-0000000000a1";
    const NAME: &str = "0123456789abcdef0123456789abcdef";

    #[test]
    fn only_the_sellers_own_random_names_are_accepted() {
        assert!(key_is_for(
            &format!("sellers/{ME}/{NAME}.jpg"),
            Kind::Photo,
            ME
        ));
        assert!(key_is_for(
            &format!("certificates/{ME}/{NAME}.webp"),
            Kind::Certificate,
            ME
        ));
        let other = "00000000-0000-4000-8000-0000000000a2";
        for (bad, kind) in [
            (format!("sellers/{other}/{NAME}.jpg"), Kind::Photo),
            (format!("certificates/{ME}/{NAME}.jpg"), Kind::Photo), // the other kind's folder
            (format!("sellers/{ME}/{NAME}.jpg"), Kind::Certificate),
            (format!("sellers/{ME}/{NAME}.gif"), Kind::Photo),
            (format!("sellers/{ME}/../{NAME}.jpg"), Kind::Photo),
            (format!("sellers/{ME}/short.jpg"), Kind::Photo),
            (format!("listings/{ME}/{NAME}.jpg"), Kind::Photo),
        ] {
            assert!(!key_is_for(&bad, kind, ME), "{bad}");
        }
    }
}
