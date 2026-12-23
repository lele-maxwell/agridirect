//! Rules for listing photos: who may add them, what a file name must look like, and how photo
//! addresses are put on listings.

use std::collections::HashMap;

use sqlx::PgPool;

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::{
        listing::{ListingView, Photo},
        my_listing::{ListingReview, MyListing},
    },
    repositories::{my_listings as listings_repo, photos as repo},
    services::{listings::is_uuid, my_listings},
    storage::{BUCKET, Found, Storage, UploadForm},
};

const TYPES: [(&str, &str); 3] = [
    ("image/jpeg", "jpg"),
    ("image/png", "png"),
    ("image/webp", "webp"),
];

/// A small copy bigger than this is not one, and is not used.
const SMALL_MAX_BYTES: u64 = 300 * 1024;

/// Anything that carries photos in an API answer.
pub trait HasPhotos {
    fn listing_id(&self) -> &str;
    fn set_photos(&mut self, photos: Vec<Photo>);
}

impl HasPhotos for MyListing {
    fn listing_id(&self) -> &str {
        &self.id
    }
    fn set_photos(&mut self, photos: Vec<Photo>) {
        self.photos = photos;
    }
}
impl HasPhotos for ListingReview {
    fn listing_id(&self) -> &str {
        &self.id
    }
    fn set_photos(&mut self, photos: Vec<Photo>) {
        self.photos = photos;
    }
}
impl HasPhotos for ListingView {
    fn listing_id(&self) -> &str {
        &self.id
    }
    fn set_photos(&mut self, photos: Vec<Photo>) {
        self.photos = photos;
    }
}

/// Puts each listing's photos on it. Without storage configured, listings simply have none.
pub async fn attach<T: HasPhotos>(
    db: &PgPool,
    store: Option<&Storage>,
    items: &mut [T],
) -> Result<(), ApiError> {
    let Some(store) = store else { return Ok(()) };
    if items.is_empty() {
        return Ok(());
    }
    let ids: Vec<String> = items.iter().map(|i| i.listing_id().to_string()).collect();
    let mut by_listing: HashMap<String, Vec<Photo>> = HashMap::new();
    for (listing, id, key, has_small) in repo::for_listings(db, &ids).await? {
        let url = store.photo_url(&key);
        let small = if has_small {
            store.photo_url(&Storage::small_key(&key))
        } else {
            url.clone()
        };
        by_listing
            .entry(listing)
            .or_default()
            .push(Photo { id, url, small });
    }
    for item in items {
        item.set_photos(by_listing.remove(item.listing_id()).unwrap_or_default());
    }
    Ok(())
}

/// `listings/<uuid>/<32 hex>.<jpg|png|webp>` for exactly this listing.
pub fn key_is_for(key: &str, listing_id: &str) -> bool {
    let Some(rest) = key.strip_prefix(&format!("listings/{listing_id}/")) else {
        return false;
    };
    let Some((name, ext)) = rest.split_once('.') else {
        return false;
    };
    name.len() == 32
        && name.chars().all(|c| matches!(c, '0'..='9' | 'a'..='f'))
        && TYPES.iter().any(|(_, e)| *e == ext)
}

async fn editable_listing(db: &PgPool, user: &AuthUser, id: &str) -> Result<MyListing, ApiError> {
    my_listings::require_seller(db, user).await?;
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    let l = listings_repo::find_mine(db, &user.id, id)
        .await?
        .ok_or(ApiError::NotFound)?;
    if !matches!(
        l.status.as_str(),
        "draft" | "rejected" | "active" | "paused"
    ) {
        return Err(ApiError::Conflict("not_editable"));
    }
    Ok(l)
}

pub fn content_type_ok(content_type: &str) -> Option<&'static str> {
    TYPES
        .iter()
        .find(|(t, _)| *t == content_type)
        .map(|(_, e)| *e)
}

/// A signed upload form for one photo, or (with `small`) for its small copy.
pub async fn upload_form(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
    listing_id: &str,
    content_type: &str,
    client_id: Option<&str>,
    small: bool,
) -> Result<UploadForm, ApiError> {
    let store = store.ok_or(ApiError::Unavailable)?;
    let ext = content_type_ok(content_type).ok_or(ApiError::BadRequest("invalid_type"))?;
    editable_listing(db, user, listing_id).await?;
    if repo::count(db, listing_id).await? >= repo::MAX_PHOTOS {
        return Err(ApiError::Conflict("too_many_photos"));
    }
    let key = match client_id {
        // The app picked the name, so repeating the upload of one photo gives one file.
        Some(c) if is_uuid(c) => {
            Storage::key_for(listing_id, &c.replace('-', "").to_lowercase(), ext)
        }
        Some(_) => return Err(ApiError::BadRequest("invalid_client_id")),
        // A small copy belongs to a photo, so the app must say which.
        None if small => return Err(ApiError::BadRequest("invalid_client_id")),
        None => Storage::new_key(listing_id, ext),
    };
    let key = if small { Storage::small_key(&key) } else { key };
    Ok(store.upload_form_now(&key, content_type))
}

/// The file must be in storage and be a photo. Anything else is deleted at once.
pub async fn require_photo(store: &Storage, bucket: &str, key: &str) -> Result<(), ApiError> {
    match store.check_photo(bucket, key).await? {
        Found::Photo(_) => Ok(()),
        Found::Missing => Err(ApiError::BadRequest("photo_not_uploaded")),
        Found::NotPhoto => {
            if store.delete(bucket, key).await.is_err() {
                tracing::warn!(bucket, "a file that is not a photo could not be deleted");
            }
            Err(ApiError::BadRequest("not_a_photo"))
        }
    }
}

/// Records an uploaded photo, after checking the file is really in storage.
pub async fn add(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
    listing_id: &str,
    key: &str,
) -> Result<MyListing, ApiError> {
    let store = store.ok_or(ApiError::Unavailable)?;
    editable_listing(db, user, listing_id).await?;
    if !key_is_for(key, listing_id) {
        return Err(ApiError::BadRequest("invalid_key"));
    }
    require_photo(store, BUCKET, key).await?;
    // No good small copy? Then lists show the full photo.
    let has_small = matches!(
        store.check_photo(BUCKET, &Storage::small_key(key)).await?,
        Found::Photo(size) if size <= SMALL_MAX_BYTES
    );
    if !repo::add(db, &user.id, listing_id, key, has_small).await? {
        // A repeat of a photo already recorded is fine; otherwise the listing is full.
        if !repo::has_key(db, listing_id, key).await? {
            return Err(ApiError::Conflict("too_many_photos"));
        }
    }
    my_listings::one(db, Some(store), user, listing_id).await
}

pub async fn remove(
    db: &PgPool,
    store: Option<&Storage>,
    user: &AuthUser,
    listing_id: &str,
    photo_id: &str,
) -> Result<MyListing, ApiError> {
    editable_listing(db, user, listing_id).await?;
    if !is_uuid(photo_id) || !repo::remove(db, &user.id, listing_id, photo_id).await? {
        return Err(ApiError::NotFound);
    }
    my_listings::one(db, store, user, listing_id).await
}

#[cfg(test)]
mod tests {
    use super::*;

    const L: &str = "00000000-0000-4000-8000-000000000001";

    #[test]
    fn only_this_listings_random_names_are_accepted() {
        let name = "0123456789abcdef0123456789abcdef";
        assert!(key_is_for(&format!("listings/{L}/{name}.jpg"), L));
        assert!(key_is_for(&format!("listings/{L}/{name}.webp"), L));
        let other = "00000000-0000-4000-8000-000000000002";
        for bad in [
            format!("listings/{other}/{name}.jpg"),
            format!("listings/{L}/{name}.gif"),
            format!("listings/{L}/../{name}.jpg"),
            format!("listings/{L}/short.jpg"),
            format!("listings/{L}/{}.jpg", name.to_uppercase()),
            format!("private/{L}/{name}.jpg"),
        ] {
            assert!(!key_is_for(&bad, L), "{bad}");
        }
    }

    #[test]
    fn only_photo_types_are_allowed() {
        assert_eq!(content_type_ok("image/jpeg"), Some("jpg"));
        assert_eq!(content_type_ok("image/svg+xml"), None);
        assert_eq!(content_type_ok("text/html"), None);
    }

    #[test]
    fn a_name_picked_by_the_app_is_a_valid_key() {
        let c = "A1B2C3D4-0000-4000-8000-0123456789AB";
        let key = Storage::key_for(L, &c.replace('-', "").to_lowercase(), "jpg");
        assert!(key_is_for(&key, L));
    }
}
