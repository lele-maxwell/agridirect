//! Token checks: signature (Keycloak's public keys), issuer, expiry and the client it was issued to.

use std::{
    collections::HashMap,
    sync::RwLock,
    time::{Duration, Instant},
};

use jsonwebtoken::{Algorithm, DecodingKey, Validation, decode, decode_header, jwk::JwkSet};
use serde::Deserialize;

use super::AuthUser;
use crate::error::ApiError;

#[derive(Debug, Deserialize)]
pub struct RealmAccess {
    #[serde(default)]
    pub roles: Vec<String>,
}

/// The parts of the token we use.
#[derive(Debug, Deserialize)]
pub struct Claims {
    pub sub: String,
    pub preferred_username: Option<String>,
    pub azp: Option<String>,
    pub realm_access: Option<RealmAccess>,
}

impl Claims {
    pub fn into_user(self) -> AuthUser {
        AuthUser {
            id: self.sub,
            phone: self.preferred_username.unwrap_or_default(),
            roles: self.realm_access.map(|r| r.roles).unwrap_or_default(),
        }
    }
}

/// Do not ask Keycloak for its keys more often than this, so a flood of bad tokens cannot
/// turn into a flood of requests to Keycloak.
const KEY_REFRESH_EVERY: Duration = Duration::from_secs(30);

pub struct Verifier {
    issuer: String,
    client_id: String,
    algorithm: Algorithm,
    jwks_url: Option<String>,
    http: reqwest::Client,
    keys: RwLock<HashMap<String, DecodingKey>>,
    last_refresh: RwLock<Option<Instant>>,
}

impl Verifier {
    /// Keycloak: tokens are signed with RS256, keys are fetched from `jwks_url` when needed.
    pub fn keycloak(issuer: String, jwks_url: String, client_id: String) -> Self {
        crate::tls::install();
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(5))
            .build()
            .expect("HTTP client");
        Self::new(
            issuer,
            client_id,
            Algorithm::RS256,
            Some(jwks_url),
            http,
            HashMap::new(),
        )
    }

    fn new(
        issuer: String,
        client_id: String,
        algorithm: Algorithm,
        jwks_url: Option<String>,
        http: reqwest::Client,
        keys: HashMap<String, DecodingKey>,
    ) -> Self {
        Self {
            issuer,
            client_id,
            algorithm,
            jwks_url,
            http,
            keys: RwLock::new(keys),
            last_refresh: RwLock::new(None),
        }
    }

    #[cfg(test)]
    pub fn for_tests(issuer: &str, client_id: &str, kid: &str, secret: &[u8]) -> Self {
        crate::tls::install();
        let keys = HashMap::from([(kid.to_string(), DecodingKey::from_secret(secret))]);
        Self::new(
            issuer.into(),
            client_id.into(),
            Algorithm::HS256,
            None,
            reqwest::Client::new(),
            keys,
        )
    }

    fn key(&self, kid: &str) -> Option<DecodingKey> {
        self.keys.read().ok()?.get(kid).cloned()
    }

    async fn refresh_keys(&self) {
        let Some(url) = &self.jwks_url else { return };
        let recent = self
            .last_refresh
            .read()
            .ok()
            .and_then(|t| *t)
            .is_some_and(|t| t.elapsed() < KEY_REFRESH_EVERY);
        if recent {
            return;
        }
        if let Ok(mut t) = self.last_refresh.write() {
            *t = Some(Instant::now());
        }
        let set = match self.http.get(url).send().await {
            Ok(res) => res.json::<JwkSet>().await,
            Err(e) => Err(e),
        };
        match set {
            Ok(set) => {
                let mut fresh = HashMap::new();
                for jwk in &set.keys {
                    if let (Some(kid), Ok(key)) = (&jwk.common.key_id, DecodingKey::from_jwk(jwk)) {
                        fresh.insert(kid.clone(), key);
                    }
                }
                if let Ok(mut keys) = self.keys.write() {
                    *keys = fresh;
                }
            }
            Err(e) => tracing::warn!(error = %e, "could not fetch the Keycloak keys"),
        }
    }

    pub async fn verify(&self, token: &str) -> Result<Claims, ApiError> {
        let header = decode_header(token).map_err(|_| ApiError::Unauthorized)?;
        if header.alg != self.algorithm {
            return Err(ApiError::Unauthorized); // never accept another algorithm (e.g. "none")
        }
        let kid = header.kid.ok_or(ApiError::Unauthorized)?;
        let key = match self.key(&kid) {
            Some(k) => k,
            None => {
                self.refresh_keys().await;
                self.key(&kid).ok_or(ApiError::Unauthorized)?
            }
        };
        let mut validation = Validation::new(self.algorithm);
        validation.set_issuer(&[&self.issuer]);
        validation.set_required_spec_claims(&["exp", "iss", "sub"]);
        validation.validate_aud = false; // Keycloak sets "aud" to "account"; "azp" says who asked
        let claims = decode::<Claims>(token, &key, &validation)
            .map_err(|_| ApiError::Unauthorized)?
            .claims;
        if claims.azp.as_deref() != Some(self.client_id.as_str()) {
            return Err(ApiError::Unauthorized);
        }
        Ok(claims)
    }
}

#[cfg(test)]
mod tests {
    use jsonwebtoken::{EncodingKey, Header};
    use serde_json::json;

    use super::*;

    const ISS: &str = "http://localhost:8180/auth/realms/agridirect";
    const SECRET: &[u8] = b"test-secret-not-used-anywhere-else";

    fn verifier() -> Verifier {
        Verifier::for_tests(ISS, "agridirect-frontend", "k1", SECRET)
    }

    fn token(kid: &str, alg: Algorithm, claims: serde_json::Value) -> String {
        let mut header = Header::new(alg);
        header.kid = Some(kid.into());
        jsonwebtoken::encode(&header, &claims, &EncodingKey::from_secret(SECRET)).unwrap()
    }

    fn good() -> serde_json::Value {
        json!({
            "sub": "00000000-0000-4000-8000-000000000001",
            "iss": ISS,
            "exp": 4_000_000_000u64,
            "azp": "agridirect-frontend",
            "preferred_username": "+237000000001",
            "realm_access": { "roles": ["farmer", "offline_access"] }
        })
    }

    #[tokio::test]
    async fn a_good_token_gives_the_user() {
        let c = verifier()
            .verify(&token("k1", Algorithm::HS256, good()))
            .await
            .unwrap();
        let user = c.into_user();
        assert_eq!(user.id, "00000000-0000-4000-8000-000000000001");
        assert_eq!(user.phone, "+237000000001");
        assert!(
            user.roles.contains(&"farmer".to_string())
                && !user.roles.contains(&"admin".to_string())
        );
    }

    #[tokio::test]
    async fn a_token_without_roles_has_none() {
        let mut c = good();
        c.as_object_mut().unwrap().remove("realm_access");
        let user = verifier()
            .verify(&token("k1", Algorithm::HS256, c))
            .await
            .unwrap()
            .into_user();
        assert!(user.roles.is_empty());
    }

    #[tokio::test]
    async fn bad_tokens_are_refused() {
        let v = verifier();
        let mut expired = good();
        expired["exp"] = json!(1_000_000_000u64);
        let mut other_issuer = good();
        other_issuer["iss"] = json!("http://evil.example/realms/agridirect");
        let mut other_client = good();
        other_client["azp"] = json!("some-other-client");
        let mut no_azp = good();
        no_azp.as_object_mut().unwrap().remove("azp");

        for bad in [
            token("k1", Algorithm::HS256, expired),
            token("k1", Algorithm::HS256, other_issuer),
            token("k1", Algorithm::HS256, other_client),
            token("k1", Algorithm::HS256, no_azp),
            token("unknown-key", Algorithm::HS256, good()), // key id we do not know
            token("k1", Algorithm::HS384, good()),          // another algorithm
            "not.a.token".to_string(),
            String::new(),
        ] {
            assert!(
                matches!(v.verify(&bad).await, Err(ApiError::Unauthorized)),
                "{bad}"
            );
        }
    }

    #[tokio::test]
    async fn a_token_signed_with_another_secret_is_refused() {
        let mut header = Header::new(Algorithm::HS256);
        header.kid = Some("k1".into());
        let forged =
            jsonwebtoken::encode(&header, &good(), &EncodingKey::from_secret(b"someone-else"))
                .unwrap();
        assert!(verifier().verify(&forged).await.is_err());
    }
}
