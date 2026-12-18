//! Lets the app read the public API from another address in development (the app on
//! :8081 or :8080, the API on :3000). In production the app and the API share one address,
//! so `CORS_ALLOW_ORIGINS` stays empty and nothing is added.
//!
//! Only the exact origins in the list are allowed. Requests that carry a sign-in token make the
//! browser ask first (a "preflight" OPTIONS request); that is answered here too. No cookies or
//! other credentials are allowed except for these exact origins, which may send the device
//! cookie to `/api/v1/auth/*` (development: the app and the API are on different ports).

use axum::{
    extract::{Request, State},
    http::{HeaderValue, Method, StatusCode, header},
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
    let origin = req
        .headers()
        .get(header::ORIGIN)
        .filter(|o| o.to_str().is_ok_and(|o| allowed.0.iter().any(|a| a == o)))
        .cloned();
    let is_preflight = req.method() == Method::OPTIONS
        && req
            .headers()
            .contains_key(header::ACCESS_CONTROL_REQUEST_METHOD);

    let mut res = match (&origin, is_preflight) {
        (Some(_), true) => {
            let mut res = Response::new(axum::body::Body::empty());
            *res.status_mut() = StatusCode::NO_CONTENT;
            let headers = res.headers_mut();
            headers.insert(
                header::ACCESS_CONTROL_ALLOW_METHODS,
                HeaderValue::from_static("GET, POST, PUT, PATCH, DELETE"),
            );
            headers.insert(
                header::ACCESS_CONTROL_ALLOW_HEADERS,
                HeaderValue::from_static("authorization, content-type"),
            );
            headers.insert(
                header::ACCESS_CONTROL_MAX_AGE,
                HeaderValue::from_static("600"),
            );
            res
        }
        _ => next.run(req).await,
    };
    if let Some(origin) = origin {
        let headers = res.headers_mut();
        headers.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, origin);
        // Needed for the device cookie, which is only ever sent to these exact origins.
        headers.insert(
            header::ACCESS_CONTROL_ALLOW_CREDENTIALS,
            HeaderValue::from_static("true"),
        );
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

    #[tokio::test]
    async fn a_preflight_from_a_listed_origin_is_answered() {
        let res = app("http://localhost:8080")
            .oneshot(
                Request::options("/x")
                    .header("origin", "http://localhost:8080")
                    .header("access-control-request-method", "GET")
                    .header("access-control-request-headers", "authorization")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), 204);
        let h = res.headers();
        assert_eq!(h["access-control-allow-origin"], "http://localhost:8080");
        assert!(
            h["access-control-allow-headers"]
                .to_str()
                .unwrap()
                .contains("authorization")
        );
    }

    #[tokio::test]
    async fn a_preflight_from_another_origin_gets_no_permission() {
        let res = app("http://localhost:8080")
            .oneshot(
                Request::options("/x")
                    .header("origin", "http://evil.example")
                    .header("access-control-request-method", "GET")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert!(res.headers().get("access-control-allow-origin").is_none());
        assert!(res.headers().get("access-control-allow-methods").is_none());
    }
}
