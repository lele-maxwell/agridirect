//! Lets the app read the public API from another address in development (the app on
//! :8081 or :8080, the API on :3000). In production the app and the API share one address,
//! so `CORS_ALLOW_ORIGINS` stays empty and nothing is added.
//!
//! Only the exact origins in the list are allowed, and only for reading: the public routes
//! are GET and need no cookies, so no preflight or credentials are involved.

use axum::{
    extract::{Request, State},
    http::{HeaderValue, header},
    middleware::Next,
    response::Response,
};

#[derive(Clone, Default)]
pub struct AllowedOrigins(pub Vec<String>);

impl AllowedOrigins {
    /// `"http://localhost:8080, http://localhost:8081"` -> two origins. Blank = none.
    pub fn parse(list: &str) -> Self {
        Self(
            list.split(',')
                .map(|o| o.trim().trim_end_matches('/').to_string())
                .filter(|o| !o.is_empty())
                .collect(),
        )
    }
}

pub async fn allow_listed_origins(
    State(allowed): State<AllowedOrigins>,
    req: Request,
    next: Next,
) -> Response {
    let origin = req.headers().get(header::ORIGIN).cloned();
    let mut res = next.run(req).await;
    if let Some(origin) = origin
        && origin
            .to_str()
            .is_ok_and(|o| allowed.0.iter().any(|a| a == o))
    {
        let headers = res.headers_mut();
        headers.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, origin);
        headers.insert(header::VARY, HeaderValue::from_static("Origin"));
    }
    res
}

#[cfg(test)]
mod tests {
    use axum::{Router, body::Body, http::Request, middleware, routing::get};
    use tower::ServiceExt;

    use super::*;

    fn app(list: &str) -> Router {
        Router::new()
            .route("/x", get(|| async { "ok" }))
            .layer(middleware::from_fn_with_state(
                AllowedOrigins::parse(list),
                allow_listed_origins,
            ))
    }

    async fn allow_header(list: &str, origin: &str) -> Option<String> {
        let res = app(list)
            .oneshot(
                Request::get("/x")
                    .header("origin", origin)
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        res.headers()
            .get("access-control-allow-origin")
            .map(|v| v.to_str().unwrap().to_string())
    }

    #[tokio::test]
    async fn a_listed_origin_is_allowed() {
        let list = "http://localhost:8080, http://localhost:8081/";
        assert_eq!(
            allow_header(list, "http://localhost:8081").await.as_deref(),
            Some("http://localhost:8081")
        );
    }

    #[tokio::test]
    async fn other_origins_get_nothing() {
        assert_eq!(
            allow_header("http://localhost:8081", "https://evil.example").await,
            None
        );
    }

    #[tokio::test]
    async fn an_empty_list_allows_nothing() {
        assert_eq!(allow_header("", "http://localhost:8081").await, None);
    }
}
