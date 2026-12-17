//! Who is calling. Checks the Keycloak access token on each request and gives the handler the
//! user, phone and roles from it. Nothing about the user is ever read from the request body.

mod verifier;

use axum::{extract::FromRequestParts, http::header, http::request::Parts};

pub use verifier::Verifier;

use crate::{error::ApiError, state::AppState};

/// The signed-in person, from a valid token.
#[derive(Debug, Clone)]
pub struct AuthUser {
    /// Keycloak user id (the token's `sub`), also `profiles.id`.
    pub id: String,
    /// The phone number: Keycloak uses it as the user name.
    pub phone: String,
    /// Realm roles: `farmer`, `cooperative`, `buyer`, `admin`.
    pub roles: Vec<String>,
}

impl AuthUser {
    pub fn has_role(&self, role: &str) -> bool {
        self.roles.iter().any(|r| r == role)
    }
}

impl FromRequestParts<AppState> for AuthUser {
    type Rejection = ApiError;

    async fn from_request_parts(parts: &mut Parts, state: &AppState) -> Result<Self, ApiError> {
        let token = parts
            .headers
            .get(header::AUTHORIZATION)
            .and_then(|v| v.to_str().ok())
            .and_then(|v| v.strip_prefix("Bearer "))
            .map(str::trim)
            .filter(|t| !t.is_empty())
            .ok_or(ApiError::Unauthorized)?;
        let verifier = state.auth.as_ref().ok_or(ApiError::Unauthorized)?;
        let claims = verifier.verify(token).await?;
        Ok(claims.into_user())
    }
}
