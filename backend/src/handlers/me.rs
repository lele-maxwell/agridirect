//! `GET /api/v1/me`: the signed-in person.

use axum::{
    Json,
    extract::{State, rejection::JsonRejection},
};

use crate::{
    auth::AuthUser,
    error::ApiError,
    models::profile::{Me, Registration, ShopInput},
    services::profiles as service,
    state::AppState,
};

pub async fn me(State(state): State<AppState>, user: AuthUser) -> Result<Json<Me>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::me(db, state.storage.as_deref(), user).await?))
}

/// `POST /api/v1/me/registration`: a signed-in person becomes a seller (waiting for approval).
pub async fn register(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<Registration>, JsonRejection>,
) -> Result<Json<Me>, ApiError> {
    let Json(reg) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    // Wrong input is refused before the database is touched.
    let reg = service::clean_registration(reg)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        service::register(db, state.storage.as_deref(), user, reg).await?,
    ))
}

/// `PUT /api/v1/me/registration`: a waiting or rejected seller fixes their details.
pub async fn edit_registration(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<Registration>, JsonRejection>,
) -> Result<Json<Me>, ApiError> {
    let Json(reg) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let reg = service::clean_registration(reg)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        service::edit(db, state.storage.as_deref(), user, reg).await?,
    ))
}

/// `PUT /api/v1/me/shop`: an approved seller changes the shop name or the place; a change goes
/// back to the team for a check.
pub async fn edit_shop(
    State(state): State<AppState>,
    user: AuthUser,
    body: Result<Json<ShopInput>, JsonRejection>,
) -> Result<Json<Me>, ApiError> {
    let Json(shop) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let shop = service::clean_shop(shop)?;
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(
        service::edit_shop(db, state.storage.as_deref(), user, shop).await?,
    ))
}

#[cfg(test)]
mod tests {
    use std::sync::Arc;

    use axum::{body::Body, http::Request, http::StatusCode};
    use jsonwebtoken::{Algorithm, EncodingKey, Header};
    use serde_json::json;
    use tower::ServiceExt;

    use crate::{auth::Verifier, routes::router, state::AppState};

    const ISS: &str = "http://localhost:8180/auth/realms/agridirect";
    const SECRET: &[u8] = b"test-secret-not-used-anywhere-else";

    fn app() -> axum::Router {
        let auth = Arc::new(Verifier::for_tests(
            ISS,
            "agridirect-frontend",
            "k1",
            SECRET,
        ));
        router(
            AppState {
                db: None,
                auth: Some(auth),
                storage: None,
                device: None,
                payments: None,
            },
            Default::default(),
        )
    }

    fn token() -> String {
        token_with(json!([]))
    }

    fn token_with(roles: serde_json::Value) -> String {
        let mut header = Header::new(Algorithm::HS256);
        header.kid = Some("k1".into());
        let claims = json!({
            "sub": "00000000-0000-4000-8000-000000000001", "iss": ISS, "exp": 4_000_000_000u64,
            "azp": "agridirect-frontend", "preferred_username": "+237000000001",
            "realm_access": { "roles": roles }
        });
        jsonwebtoken::encode(&header, &claims, &EncodingKey::from_secret(SECRET)).unwrap()
    }

    async fn status(app: axum::Router, auth: Option<String>) -> StatusCode {
        let mut req = Request::get("/api/v1/me");
        if let Some(a) = auth {
            req = req.header("authorization", a);
        }
        app.oneshot(req.body(Body::empty()).unwrap())
            .await
            .unwrap()
            .status()
    }

    #[tokio::test]
    async fn without_a_token_it_is_401() {
        assert_eq!(status(app(), None).await, StatusCode::UNAUTHORIZED);
    }

    #[tokio::test]
    async fn a_bad_token_is_401() {
        for bad in ["Bearer nonsense", "Bearer ", "Basic abc", "nonsense"] {
            assert_eq!(
                status(app(), Some(bad.into())).await,
                StatusCode::UNAUTHORIZED,
                "{bad}"
            );
        }
    }

    #[tokio::test]
    async fn a_good_token_gets_past_the_check() {
        // No database in this test, so a valid caller reaches the database step: 503, not 401.
        let res = status(app(), Some(format!("Bearer {}", token()))).await;
        assert_eq!(res, StatusCode::SERVICE_UNAVAILABLE);
    }

    #[tokio::test]
    async fn with_no_keycloak_configured_nobody_gets_in() {
        let app = router(AppState::default(), Default::default());
        let res = status(app, Some(format!("Bearer {}", token()))).await;
        assert_eq!(res, StatusCode::UNAUTHORIZED);
    }

    async fn send(method: &str, uri: &str, token: Option<String>, body: &str) -> StatusCode {
        let mut req = Request::builder()
            .method(method)
            .uri(uri)
            .header("content-type", "application/json");
        if let Some(t) = token {
            req = req.header("authorization", format!("Bearer {t}"));
        }
        app()
            .oneshot(req.body(Body::from(body.to_string())).unwrap())
            .await
            .unwrap()
            .status()
    }

    const GOOD: &str = r#"{"kind":"farmer","full_name":"Paul Mbarga","display_name":"Green Valley Farm","region":"west","town":"Foumbot","language":"en"}"#;

    #[tokio::test]
    async fn registering_needs_a_token_and_a_sensible_body() {
        let uri = "/api/v1/me/registration";
        assert_eq!(
            send("POST", uri, None, GOOD).await,
            StatusCode::UNAUTHORIZED
        );
        let t = || Some(token());
        for bad in [
            "not json",
            "{}",
            &GOOD.replace("farmer", "admin"),
            &GOOD.replace("Paul Mbarga", "P"),
            &GOOD.replace("\"en\"", "\"de\""),
        ] {
            assert_eq!(
                send("POST", uri, t(), bad).await,
                StatusCode::BAD_REQUEST,
                "{bad}"
            );
        }
        // A good body reaches the database step (not available in this test).
        assert_eq!(
            send("POST", uri, t(), GOOD).await,
            StatusCode::SERVICE_UNAVAILABLE
        );
    }

    #[tokio::test]
    async fn only_admins_use_the_review_routes() {
        let id = "00000000-0000-4000-8000-0000000000d1";
        let routes = [
            ("GET", "/api/v1/admin/sellers".to_string()),
            ("POST", format!("/api/v1/admin/sellers/{id}/approve")),
        ];
        for (method, uri) in routes {
            assert_eq!(send(method, &uri, None, "").await, StatusCode::UNAUTHORIZED);
            let seller = token_with(json!(["farmer"]));
            assert_eq!(
                send(method, &uri, Some(seller), "").await,
                StatusCode::FORBIDDEN
            );
            // An admin gets past the role check and reaches the database step.
            let admin = token_with(json!(["admin"]));
            assert_eq!(
                send(method, &uri, Some(admin), "").await,
                StatusCode::SERVICE_UNAVAILABLE
            );
        }
    }

    #[tokio::test]
    async fn deciding_with_a_reason_needs_the_admin_and_a_reason() {
        let id = "00000000-0000-4000-8000-0000000000d1";
        let good = r#"{"reason":"Please add your town"}"#;
        for what in ["reject", "changes"] {
            let uri = format!("/api/v1/admin/sellers/{id}/{what}");
            assert_eq!(
                send("POST", &uri, None, good).await,
                StatusCode::UNAUTHORIZED
            );
            let seller = token_with(json!(["farmer"]));
            assert_eq!(
                send("POST", &uri, Some(seller), good).await,
                StatusCode::FORBIDDEN
            );
            let admin = || Some(token_with(json!(["admin"])));
            for bad in ["", "{}", r#"{"reason":"no"}"#, r#"{"reason":"   "}"#] {
                assert_eq!(
                    send("POST", &uri, admin(), bad).await,
                    StatusCode::BAD_REQUEST,
                    "{what} {bad}"
                );
            }
            assert_eq!(
                send("POST", &uri, admin(), good).await,
                StatusCode::SERVICE_UNAVAILABLE
            );
        }
    }

    #[tokio::test]
    async fn editing_details_needs_a_token_and_a_sensible_body() {
        let uri = "/api/v1/me/registration";
        assert_eq!(send("PUT", uri, None, GOOD).await, StatusCode::UNAUTHORIZED);
        let t = || Some(token());
        assert_eq!(
            send("PUT", uri, t(), &GOOD.replace("Paul Mbarga", "P")).await,
            StatusCode::BAD_REQUEST
        );
        assert_eq!(
            send("PUT", uri, t(), GOOD).await,
            StatusCode::SERVICE_UNAVAILABLE
        );
    }

    #[tokio::test]
    async fn the_users_and_activity_routes_are_for_admins() {
        let id = "00000000-0000-4000-8000-0000000000d1";
        let routes = [
            ("GET", "/api/v1/admin/users".to_string()),
            ("GET", "/api/v1/admin/activity".to_string()),
            ("POST", format!("/api/v1/admin/users/{id}/reactivate")),
        ];
        for (method, uri) in routes {
            assert_eq!(send(method, &uri, None, "").await, StatusCode::UNAUTHORIZED);
            let seller = token_with(json!(["farmer"]));
            assert_eq!(
                send(method, &uri, Some(seller), "").await,
                StatusCode::FORBIDDEN
            );
            let admin = token_with(json!(["admin"]));
            assert_eq!(
                send(method, &uri, Some(admin), "").await,
                StatusCode::SERVICE_UNAVAILABLE
            );
        }
        let suspend = format!("/api/v1/admin/users/{id}/suspend");
        let admin = || Some(token_with(json!(["admin"])));
        assert_eq!(
            send(
                "POST",
                &suspend,
                Some(token_with(json!(["buyer"]))),
                r#"{"reason":"Spam"}"#
            )
            .await,
            StatusCode::FORBIDDEN
        );
        assert_eq!(
            send("POST", &suspend, admin(), "{}").await,
            StatusCode::BAD_REQUEST
        );
        assert_eq!(
            send("POST", &suspend, admin(), r#"{"reason":"Spam messages"}"#).await,
            StatusCode::SERVICE_UNAVAILABLE
        );
    }

    const LISTING: &str = r#"{"category":"cocoa","title":"Dry cocoa beans","quantity":50,"unit":"bag","min_order_qty":5,"price":1400,"available_until":"2027-03-01"}"#;

    #[tokio::test]
    async fn seller_listing_routes_check_the_caller_and_the_body() {
        let id = "00000000-0000-4000-8000-0000000000d1";
        let routes = [
            ("POST", "/api/v1/me/listings".to_string()),
            ("PUT", format!("/api/v1/me/listings/{id}")),
        ];
        for (method, uri) in routes {
            assert_eq!(
                send(method, &uri, None, LISTING).await,
                StatusCode::UNAUTHORIZED
            );
            for bad in [
                "nope",
                "{}",
                &LISTING.replace("bag", "ton"),
                &LISTING.replace("50", "0"),
            ] {
                assert_eq!(
                    send(method, &uri, Some(token()), bad).await,
                    StatusCode::BAD_REQUEST,
                    "{bad}"
                );
            }
            // A good body reaches the database step.
            assert_eq!(
                send(method, &uri, Some(token()), LISTING).await,
                StatusCode::SERVICE_UNAVAILABLE
            );
        }
        for (method, uri) in [
            ("GET", "/api/v1/me/listings".to_string()),
            ("POST", format!("/api/v1/me/listings/{id}/submit")),
        ] {
            assert_eq!(send(method, &uri, None, "").await, StatusCode::UNAUTHORIZED);
        }
    }

    #[tokio::test]
    async fn only_admins_review_listings() {
        let id = "00000000-0000-4000-8000-0000000000d1";
        for (method, uri) in [
            ("GET", "/api/v1/admin/listings".to_string()),
            ("POST", format!("/api/v1/admin/listings/{id}/approve")),
            ("POST", format!("/api/v1/admin/listings/{id}/reject")),
        ] {
            assert_eq!(send(method, &uri, None, "").await, StatusCode::UNAUTHORIZED);
            let seller = token_with(json!(["farmer"]));
            assert_eq!(
                send(method, &uri, Some(seller), "").await,
                StatusCode::FORBIDDEN
            );
            let admin = token_with(json!(["admin"]));
            assert_eq!(
                send(method, &uri, Some(admin), "").await,
                StatusCode::SERVICE_UNAVAILABLE
            );
        }
    }

    #[tokio::test]
    async fn photo_routes_need_a_token_and_a_sensible_body() {
        let id = "00000000-0000-4000-8000-0000000000d1";
        let photo = "00000000-0000-4000-8000-0000000000f1";
        let upload = format!("/api/v1/me/listings/{id}/photos/upload");
        let add = format!("/api/v1/me/listings/{id}/photos");
        let remove = format!("/api/v1/me/listings/{id}/photos/{photo}");
        for (method, uri) in [("POST", &upload), ("POST", &add), ("DELETE", &remove)] {
            assert_eq!(
                send(method, uri, None, "{}").await,
                StatusCode::UNAUTHORIZED
            );
        }
        assert_eq!(
            send("POST", &upload, Some(token()), "nope").await,
            StatusCode::BAD_REQUEST
        );
        assert_eq!(
            send("POST", &add, Some(token()), "{}").await,
            StatusCode::BAD_REQUEST
        );
        // Without photo storage configured, a valid request is "unavailable", not an error page.
        assert_eq!(
            send(
                "POST",
                &upload,
                Some(token()),
                r#"{"content_type":"image/jpeg"}"#
            )
            .await,
            StatusCode::SERVICE_UNAVAILABLE
        );
    }

    #[tokio::test]
    async fn photo_and_certificate_routes_check_the_caller_first() {
        let t = Some(token());
        for (m, uri) in [
            ("POST", "/api/v1/me/photo/upload"),
            ("POST", "/api/v1/me/photo"),
            ("DELETE", "/api/v1/me/photo"),
            ("POST", "/api/v1/me/certificate/upload"),
            ("POST", "/api/v1/me/certificate"),
            (
                "GET",
                "/api/v1/admin/sellers/00000000-0000-4000-8000-000000000001/certificate",
            ),
        ] {
            assert_eq!(
                send(m, uri, None, "{}").await,
                StatusCode::UNAUTHORIZED,
                "{uri}"
            );
        }
        // A bad body is refused before anything else; a signed-in non-admin cannot read a certificate.
        assert_eq!(
            send("POST", "/api/v1/me/photo/upload", t.clone(), "nope").await,
            StatusCode::BAD_REQUEST
        );
        assert_eq!(
            send(
                "GET",
                "/api/v1/admin/sellers/00000000-0000-4000-8000-000000000001/certificate",
                t,
                ""
            )
            .await,
            StatusCode::FORBIDDEN
        );
    }

    #[tokio::test]
    async fn device_sign_in_routes_answer_without_a_database() {
        // Nothing configured: the code exchange and renewal are "try later", sign-out too, and a
        // body that is not JSON is refused first.
        assert_eq!(
            send("POST", "/api/v1/auth/session", None, "nope").await,
            StatusCode::BAD_REQUEST
        );
        for uri in ["/api/v1/auth/refresh", "/api/v1/auth/logout"] {
            assert_eq!(
                send("POST", uri, None, "").await,
                StatusCode::SERVICE_UNAVAILABLE,
                "{uri}"
            );
        }
    }

    #[tokio::test]
    async fn report_routes_check_the_caller_and_the_body() {
        let t = Some(token());
        let l = "00000000-0000-4000-8000-000000000001";
        assert_eq!(
            send("POST", "/api/v1/reports", None, "{}").await,
            StatusCode::UNAUTHORIZED
        );
        assert_eq!(
            send("POST", "/api/v1/reports", t.clone(), "nope").await,
            StatusCode::BAD_REQUEST
        );
        // A signed-in non-admin cannot read or act on the admin reports.
        assert_eq!(
            send("GET", "/api/v1/admin/reports", t.clone(), "").await,
            StatusCode::FORBIDDEN
        );
        for action in ["hide", "dismiss", "suspend"] {
            let uri = format!("/api/v1/admin/reports/{l}/{action}");
            assert_eq!(
                send("POST", &uri, t.clone(), "").await,
                StatusCode::FORBIDDEN
            );
        }
    }

    #[tokio::test]
    async fn the_overview_is_for_admins() {
        let uri = "/api/v1/admin/overview";
        assert_eq!(send("GET", uri, None, "").await, StatusCode::UNAUTHORIZED);
        assert_eq!(
            send("GET", uri, Some(token()), "").await,
            StatusCode::FORBIDDEN
        );
        let admin = token_with(serde_json::json!(["admin"]));
        // An admin gets past the check; this test has no database.
        assert_eq!(
            send("GET", uri, Some(admin), "").await,
            StatusCode::SERVICE_UNAVAILABLE
        );
    }

    #[tokio::test]
    async fn the_stale_routes_are_for_admins() {
        let l = "00000000-0000-4000-8000-000000000001";
        for (m, uri) in [
            ("GET", "/api/v1/admin/stale-listings".to_string()),
            ("POST", format!("/api/v1/admin/listings/{l}/remind")),
        ] {
            assert_eq!(
                send(m, &uri, None, "").await,
                StatusCode::UNAUTHORIZED,
                "{uri}"
            );
            assert_eq!(
                send(m, &uri, Some(token()), "").await,
                StatusCode::FORBIDDEN,
                "{uri}"
            );
            let admin = token_with(serde_json::json!(["admin"]));
            assert_eq!(
                send(m, &uri, Some(admin), "").await,
                StatusCode::SERVICE_UNAVAILABLE
            );
        }
    }

    #[tokio::test]
    async fn the_request_log_is_for_admins() {
        let uri = "/api/v1/admin/requests";
        assert_eq!(send("GET", uri, None, "").await, StatusCode::UNAUTHORIZED);
        assert_eq!(
            send("GET", uri, Some(token()), "").await,
            StatusCode::FORBIDDEN
        );
        let admin = token_with(serde_json::json!(["admin"]));
        assert_eq!(
            send("GET", uri, Some(admin), "").await,
            StatusCode::SERVICE_UNAVAILABLE
        );
    }
}
