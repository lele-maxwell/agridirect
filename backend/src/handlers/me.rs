//! `GET /api/v1/me`: the signed-in person.

use axum::{Json, extract::State};

use crate::{
    auth::AuthUser, error::ApiError, models::profile::Me, services::profiles as service,
    state::AppState,
};

pub async fn me(State(state): State<AppState>, user: AuthUser) -> Result<Json<Me>, ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    Ok(Json(service::me(db, user).await?))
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
            },
            Default::default(),
        )
    }

    fn token() -> String {
        let mut header = Header::new(Algorithm::HS256);
        header.kid = Some("k1".into());
        let claims = json!({
            "sub": "00000000-0000-4000-8000-000000000001", "iss": ISS, "exp": 4_000_000_000u64,
            "azp": "agridirect-frontend", "preferred_username": "+237000000001"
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
}
