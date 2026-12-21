//! Rules for the public listing questions: check what the caller asked, then ask the database.

use sqlx::PgPool;

use crate::{
    error::ApiError,
    models::listing::{ListingFilter, ListingView, SellerView, Sort},
    repositories::listings as repo,
    services::photos::attach,
    storage::{MEDIA_BUCKET, Storage},
};

/// What the caller put in the query string, before any check.
#[derive(Default)]
pub struct RawFilter {
    pub category: Option<String>,
    pub region: Option<String>,
    pub kind: Option<String>,
    pub q: Option<String>,
    pub sort: Option<String>,
    pub limit: Option<i64>,
}

const DEFAULT_LIMIT: i64 = 50;
const MAX_LIMIT: i64 = 100;
const MAX_TEXT: usize = 80;

fn clean(value: Option<String>) -> Option<String> {
    value
        .map(|v| v.trim().to_string())
        .filter(|v| !v.is_empty())
}

/// Escape the characters that mean something to ILIKE, so a search is plain text.
fn like_pattern(text: &str) -> String {
    let mut out = String::from("%");
    for c in text.chars() {
        if matches!(c, '\\' | '%' | '_') {
            out.push('\\');
        }
        out.push(c);
    }
    out.push('%');
    out
}

pub fn check_filter(raw: RawFilter) -> Result<ListingFilter, ApiError> {
    let role = match clean(raw.kind).as_deref() {
        None => None,
        Some("farm") => Some("farmer"),
        Some("coop") => Some("cooperative"),
        Some(_) => return Err(ApiError::BadRequest("invalid_kind")),
    };
    let sort = match clean(raw.sort).as_deref() {
        None | Some("recent") => Sort::Recent,
        Some("qty") => Sort::Quantity,
        Some("until") => Sort::Until,
        Some(_) => return Err(ApiError::BadRequest("invalid_sort")),
    };
    let limit = match raw.limit {
        None => DEFAULT_LIMIT,
        Some(n) if (1..=MAX_LIMIT).contains(&n) => n,
        Some(_) => return Err(ApiError::BadRequest("invalid_limit")),
    };
    let search = clean(raw.q);
    if search
        .as_ref()
        .is_some_and(|s| s.chars().count() > MAX_TEXT)
    {
        return Err(ApiError::BadRequest("invalid_query"));
    }
    let slug = |v: Option<String>| clean(v).filter(|s| s.len() <= MAX_TEXT);
    Ok(ListingFilter {
        category: slug(raw.category),
        region: slug(raw.region),
        role,
        search: search.as_deref().map(like_pattern),
        sort,
        limit,
    })
}

/// A UUID in text form (8-4-4-4-12 hex). Checked here so a bad id is a 404, not a database error.
pub fn is_uuid(id: &str) -> bool {
    let parts: Vec<&str> = id.split('-').collect();
    parts.len() == 5
        && [8, 4, 4, 4, 12]
            .iter()
            .zip(&parts)
            .all(|(n, p)| p.len() == *n && p.chars().all(|c| c.is_ascii_hexdigit()))
}

pub async fn list(
    db: &PgPool,
    store: Option<&Storage>,
    filter: &ListingFilter,
) -> Result<Vec<ListingView>, ApiError> {
    let rows = repo::find_listings(db, filter).await?;
    let mut views: Vec<ListingView> = rows.into_iter().map(Into::into).collect();
    attach(db, store, &mut views).await?;
    Ok(views)
}

/// Counts one view of a live listing. Nothing about who looked is kept.
pub async fn record_view(db: &PgPool, id: &str) -> Result<(), ApiError> {
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    repo::add_view(db, id).await?;
    Ok(())
}

pub async fn listing(
    db: &PgPool,
    store: Option<&Storage>,
    id: &str,
) -> Result<ListingView, ApiError> {
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    let row = repo::find_listing(db, id)
        .await?
        .ok_or(ApiError::NotFound)?;
    let mut views = vec![ListingView::from(row)];
    attach(db, store, &mut views).await?;
    views.pop().ok_or(ApiError::Internal)
}

pub async fn seller(
    db: &PgPool,
    store: Option<&Storage>,
    id: &str,
) -> Result<SellerView, ApiError> {
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    let row = repo::find_seller(db, id).await?.ok_or(ApiError::NotFound)?;
    let photo = store
        .zip(row.photo_key.clone())
        .map(|(s, k)| s.public_file_url(MEDIA_BUCKET, &k));
    let mut view = SellerView::from(row);
    view.photo = photo;
    Ok(view)
}

pub async fn seller_listings(
    db: &PgPool,
    store: Option<&Storage>,
    id: &str,
) -> Result<Vec<ListingView>, ApiError> {
    if !is_uuid(id) {
        return Err(ApiError::NotFound);
    }
    // An unknown or hidden seller is a 404, not an empty list.
    repo::find_seller(db, id).await?.ok_or(ApiError::NotFound)?;
    let rows = repo::find_seller_listings(db, id).await?;
    let mut views: Vec<ListingView> = rows.into_iter().map(Into::into).collect();
    attach(db, store, &mut views).await?;
    Ok(views)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_are_recent_and_fifty() {
        let f = check_filter(RawFilter::default()).unwrap();
        assert_eq!(f.sort, Sort::Recent);
        assert_eq!(f.limit, 50);
        assert!(f.role.is_none() && f.search.is_none());
    }

    #[test]
    fn kind_maps_to_a_role() {
        let f = check_filter(RawFilter {
            kind: Some("coop".into()),
            ..Default::default()
        })
        .unwrap();
        assert_eq!(f.role, Some("cooperative"));
    }

    #[test]
    fn bad_values_are_refused() {
        for raw in [
            RawFilter {
                kind: Some("shop".into()),
                ..Default::default()
            },
            RawFilter {
                sort: Some("price".into()),
                ..Default::default()
            },
            RawFilter {
                limit: Some(0),
                ..Default::default()
            },
            RawFilter {
                limit: Some(101),
                ..Default::default()
            },
            RawFilter {
                q: Some("x".repeat(81)),
                ..Default::default()
            },
        ] {
            assert!(matches!(check_filter(raw), Err(ApiError::BadRequest(_))));
        }
    }

    #[test]
    fn search_text_is_escaped() {
        let f = check_filter(RawFilter {
            q: Some(" 50%_off\\ ".into()),
            ..Default::default()
        })
        .unwrap();
        assert_eq!(f.search.as_deref(), Some("%50\\%\\_off\\\\%"));
    }

    #[test]
    fn blank_filters_count_as_missing() {
        let f = check_filter(RawFilter {
            category: Some("  ".into()),
            q: Some("".into()),
            ..Default::default()
        })
        .unwrap();
        assert!(f.category.is_none() && f.search.is_none());
    }

    #[test]
    fn uuid_check() {
        assert!(is_uuid("00000000-0000-4000-8000-0000000000e1"));
        assert!(!is_uuid("1"));
        assert!(!is_uuid("00000000-0000-4000-8000-0000000000e1'; DROP"));
    }
}
