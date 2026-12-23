//! Deletes stored files that nothing uses any more: photos of deleted listings, replaced shop
//! photos and certificates, and uploads that were never recorded. See
//! `docs/features/photo-storage.md` for the safety rules.

use std::collections::HashSet;

use sqlx::PgPool;

use crate::{
    repositories::files as repo,
    services::listings::is_uuid,
    storage::{BUCKET, MEDIA_BUCKET, PRIVATE_BUCKET, Storage, now_secs},
};

/// An upload this young may still be waiting to be recorded.
const KEEP_SECONDS: i64 = 2 * 86_400;

/// Each bucket and the folder our files are in.
const PLACES: [(&str, &str); 3] = [
    (BUCKET, "listings"),
    (MEDIA_BUCKET, "sellers"),
    (PRIVATE_BUCKET, "certificates"),
];

/// The photo a file belongs to: itself, or for a small copy the full one. None if the name is not
/// in our own shape, `<folder>/<uuid>/<32 hex>[_s].<jpg|png|webp>`: such a file is left alone.
fn photo_of(key: &str, folder: &str) -> Option<String> {
    let mut parts = key.split('/');
    let (Some(f), Some(id), Some(file), None) =
        (parts.next(), parts.next(), parts.next(), parts.next())
    else {
        return None;
    };
    let (name, ext) = file.split_once('.')?;
    let name = name.strip_suffix("_s").unwrap_or(name);
    let ours = f == folder
        && is_uuid(id)
        && name.len() == 32
        && name.chars().all(|c| matches!(c, '0'..='9' | 'a'..='f'))
        && ["jpg", "png", "webp"].contains(&ext);
    ours.then(|| format!("{folder}/{id}/{name}.{ext}"))
}

/// One round over the three buckets.
pub async fn run(db: &PgPool, store: &Storage) {
    match repo::any(db).await {
        Ok(true) => {}
        Ok(false) => return tracing::info!("file clean-up skipped: the database knows no files"),
        Err(e) => return tracing::warn!(error = %e, "file clean-up failed"),
    }
    for (bucket, folder) in PLACES {
        match clean(db, store, bucket, folder).await {
            Ok(0) => {}
            Ok(n) => tracing::info!(bucket, files = n, "deleted unused files"),
            Err(why) => return tracing::warn!(bucket, why, "file clean-up stopped"),
        }
    }
}

async fn clean(
    db: &PgPool,
    store: &Storage,
    bucket: &str,
    folder: &str,
) -> Result<u32, &'static str> {
    let mut after = String::new();
    let mut deleted = 0;
    loop {
        let page = store
            .list(bucket, &after)
            .await
            .map_err(|_| "storage did not answer")?;
        let old: Vec<(&str, String)> = page
            .files
            .iter()
            .filter(|f| f.older_than(now_secs(), KEEP_SECONDS))
            .filter_map(|f| Some((f.key.as_str(), photo_of(&f.key, folder)?)))
            .collect();
        let photos: Vec<String> = old.iter().map(|(_, photo)| photo.clone()).collect();
        let unused: HashSet<String> = repo::unused(db, bucket, &photos)
            .await
            .map_err(|_| "database did not answer")?
            .into_iter()
            .collect();
        for (key, photo) in old {
            if unused.contains(&photo) {
                store
                    .delete(bucket, key)
                    .await
                    .map_err(|_| "storage did not answer")?;
                deleted += 1;
            }
        }
        match page.files.last() {
            Some(last) if page.more && last.key > after => after = last.key.clone(),
            _ => return Ok(deleted),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const ID: &str = "00000000-0000-4000-8000-0000000000a1";
    const NAME: &str = "0123456789abcdef0123456789abcdef";

    #[test]
    fn a_small_copy_belongs_to_its_full_photo() {
        let full = format!("listings/{ID}/{NAME}.jpg");
        assert_eq!(photo_of(&full, "listings"), Some(full.clone()));
        assert_eq!(
            photo_of(&format!("listings/{ID}/{NAME}_s.jpg"), "listings"),
            Some(full)
        );
    }

    #[test]
    fn files_we_did_not_name_are_left_alone() {
        for key in [
            "readme.txt".to_string(),
            format!("listings/{NAME}.jpg"),
            format!("listings/{ID}/photo.jpg"),
            format!("listings/{ID}/{NAME}.pdf"),
            format!("listings/{ID}/{NAME}_x.jpg"),
            format!("listings/{ID}/more/{NAME}.jpg"),
            format!("backup/{ID}/{NAME}.jpg"),
            format!("sellers/{ID}/{NAME}.jpg"), // another bucket's folder
        ] {
            assert_eq!(photo_of(&key, "listings"), None, "{key}");
        }
    }
}
