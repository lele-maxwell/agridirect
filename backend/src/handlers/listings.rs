//! Public listing routes. Thin: read the request, call the service, return JSON.

use axum::{
    Json,
    extract::{Path, Query, State},
};
use serde::Deserialize;
use sqlx::PgPool;

use crate::{
    error::ApiError,
    models::listing::{ListingView, SellerView},
    services::listings::{self as service, RawFilter},
    state::AppState,
};

#[derive(Deserialize)]
pub struct ListQuery {
    category: Option<String>,
    region: Option<String>,
    kind: Option<String>,
    q: Option<String>,
    sort: Option<String>,
    limit: Option<i64>,
}

fn pool(state: &AppState) -> Result<&PgPool, ApiError> {
    state.db.as_ref().ok_or(ApiError::Unavailable)
}

/// `GET /api/v1/listings`
pub async fn list(
    State(state): State<AppState>,
    Query(query): Query<ListQuery>,
) -> Result<Json<Vec<ListingView>>, ApiError> {
    let filter = service::check_filter(RawFilter {
        category: query.category,
        region: query.region,
        kind: query.kind,
        q: query.q,
        sort: query.sort,
        limit: query.limit,
    })?;
    Ok(Json(
        service::list(pool(&state)?, state.storage.as_deref(), &filter).await?,
    ))
}

/// `GET /api/v1/listings/{id}`
pub async fn listing(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<ListingView>, ApiError> {
    Ok(Json(
        service::listing(pool(&state)?, state.storage.as_deref(), &id).await?,
    ))
}

/// `POST /api/v1/listings/{id}/view`: a buyer opened the listing page (counts one view).
pub async fn view(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<axum::http::StatusCode, ApiError> {
    service::record_view(pool(&state)?, &id).await?;
    Ok(axum::http::StatusCode::NO_CONTENT)
}

/// `GET /api/v1/sellers/{id}`
pub async fn seller(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<SellerView>, ApiError> {
    Ok(Json(
        service::seller(pool(&state)?, state.storage.as_deref(), &id).await?,
    ))
}

/// `GET /api/v1/sellers/{id}/listings`
pub async fn seller_listings(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<Vec<ListingView>>, ApiError> {
    Ok(Json(
        service::seller_listings(pool(&state)?, state.storage.as_deref(), &id).await?,
    ))
}

#[cfg(test)]
mod tests {
    use axum::{body::Body, http::Request, http::StatusCode};
    use http_body_util::BodyExt;
    use tower::ServiceExt;

    use crate::{routes::router, state::AppState};

    async fn get(uri: &str) -> (StatusCode, serde_json::Value) {
        let res = router(AppState::default(), Default::default())
            .oneshot(Request::get(uri).body(Body::empty()).unwrap())
            .await
            .unwrap();
        let status = res.status();
        let body = res.into_body().collect().await.unwrap().to_bytes();
        (status, serde_json::from_slice(&body).unwrap_or_default())
    }

    #[tokio::test]
    async fn without_a_database_the_list_is_503() {
        let (status, body) = get("/api/v1/listings").await;
        assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
        assert_eq!(body["error"]["code"], "unavailable");
    }

    #[tokio::test]
    async fn a_bad_filter_is_400_before_the_database_is_used() {
        let (status, body) = get("/api/v1/listings?sort=price").await;
        assert_eq!(status, StatusCode::BAD_REQUEST);
        assert_eq!(body["error"]["code"], "invalid_sort");
        assert_eq!(body["error"]["message_key"], "error.badRequest");
    }

    #[tokio::test]
    async fn the_routes_exist_under_v1() {
        for uri in [
            "/api/v1/listings/00000000-0000-4000-8000-0000000000e1",
            "/api/v1/sellers/00000000-0000-4000-8000-0000000000d1",
            "/api/v1/sellers/00000000-0000-4000-8000-0000000000d1/listings",
        ] {
            let (status, _) = get(uri).await;
            assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE, "{uri}");
        }
    }
}
