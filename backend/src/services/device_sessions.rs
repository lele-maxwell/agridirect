//! A signed-in device: the refresh token is kept here, encrypted, and the browser holds only a
//! random cookie that scripts cannot read (see `docs/features/device-session-cookie.md`).

use ring::digest::{SHA256, digest};
use serde::Serialize;
use sqlx::PgPool;

use crate::{
    error::ApiError,
    keycloak::{Grant, TokenClient, TokenError, subject_of},
    repositories::device_sessions as repo,
    sealing::Sealer,
    storage::Storage,
};

/// What the API needs to keep device sessions: the key and the way to reach Keycloak.
pub struct Device {
    pub sealer: Sealer,
    pub keycloak: TokenClient,
    /// Mark the cookie `Secure` (the site is served over https).
    pub secure_cookie: bool,
}

/// What the app gets: short-lived tokens only, never the refresh token.
#[derive(Serialize)]
pub struct Tokens {
    pub access_token: String,
    pub id_token: String,
    pub expires_in: u64,
}

impl From<Grant> for Tokens {
    fn from(g: Grant) -> Self {
        Self {
            access_token: g.access_token,
            id_token: g.id_token,
            expires_in: g.expires_in,
        }
    }
}

fn hash(cookie: &str) -> Vec<u8> {
    digest(&SHA256, cookie.as_bytes()).as_ref().to_vec()
}

/// 64 hex characters, as `new_cookie` makes them.
pub fn cookie_is_valid(cookie: &str) -> bool {
    cookie.len() == 64
        && cookie
            .bytes()
            .all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
}

fn new_cookie() -> String {
    format!("{}{}", Storage::random_name(), Storage::random_name())
}

/// The browser's name, cut short, so a future "your devices" list can tell them apart.
fn label_of(user_agent: &str) -> String {
    user_agent
        .chars()
        .filter(|c| !c.is_control())
        .take(80)
        .collect()
}

fn token_error(e: TokenError) -> ApiError {
    match e {
        TokenError::Refused => ApiError::Unauthorized,
        TokenError::Unreachable => ApiError::Unavailable,
    }
}

fn valid_text(s: &str, min: usize, max: usize) -> bool {
    (min..=max).contains(&s.len()) && !s.chars().any(char::is_control)
}

/// Trades a sign-in code for tokens and starts a device session. Gives back the cookie value.
pub async fn create(
    db: &PgPool,
    dev: &Device,
    code: &str,
    verifier: &str,
    redirect_uri: &str,
    user_agent: &str,
) -> Result<(String, Tokens), ApiError> {
    let url_ok = redirect_uri.starts_with("http://") || redirect_uri.starts_with("https://");
    if !valid_text(code, 1, 2048)
        || !valid_text(verifier, 43, 128)
        || !valid_text(redirect_uri, 1, 300)
        || !url_ok
    {
        return Err(ApiError::BadRequest("invalid_body"));
    }
    let grant = dev
        .keycloak
        .exchange(code, verifier, redirect_uri)
        .await
        .map_err(token_error)?;
    let user = subject_of(&grant.access_token).ok_or(ApiError::Internal)?;
    let cookie = new_cookie();
    let sealed = dev.sealer.seal(grant.refresh_token.as_bytes());
    repo::insert(db, &hash(&cookie), &user, &sealed, &label_of(user_agent)).await?;
    Ok((cookie, grant.into()))
}

/// Renews the device's tokens. A refused token ends the session; a Keycloak outage does not.
pub async fn refresh(db: &PgPool, dev: &Device, cookie: &str) -> Result<Tokens, ApiError> {
    if !cookie_is_valid(cookie) {
        return Err(ApiError::Unauthorized);
    }
    let mut tx = db.begin().await?;
    let (id, sealed) = repo::lock_live(&mut tx, &hash(cookie))
        .await?
        .ok_or(ApiError::Unauthorized)?;
    let token = dev
        .sealer
        .open(&sealed)
        .and_then(|b| String::from_utf8(b).ok());
    let Some(token) = token else {
        repo::revoke_id(&mut tx, &id).await?;
        tx.commit().await?;
        return Err(ApiError::Unauthorized);
    };
    match dev.keycloak.refresh(&token).await {
        Ok(grant) => {
            let sealed = dev.sealer.seal(grant.refresh_token.as_bytes());
            repo::store_token(&mut tx, &id, &sealed).await?;
            tx.commit().await?;
            Ok(grant.into())
        }
        Err(TokenError::Refused) => {
            repo::revoke_id(&mut tx, &id).await?;
            tx.commit().await?;
            Err(ApiError::Unauthorized)
        }
        Err(TokenError::Unreachable) => Err(ApiError::Unavailable), // the lock is released on drop
    }
}

/// Ends the device session here and at Keycloak. Fine to call with nothing to end.
pub async fn logout(db: &PgPool, dev: &Device, cookie: &str) -> Result<(), ApiError> {
    if !cookie_is_valid(cookie) {
        return Ok(());
    }
    if let Some(sealed) = repo::revoke(db, &hash(cookie)).await?
        && let Some(token) = dev
            .sealer
            .open(&sealed)
            .and_then(|b| String::from_utf8(b).ok())
    {
        dev.keycloak.end_session(&token).await;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cookies_are_64_random_hex_characters() {
        let a = new_cookie();
        assert!(cookie_is_valid(&a));
        assert_ne!(a, new_cookie());
        for bad in ["", "abc", &"A".repeat(64), &"g".repeat(64), &"a".repeat(65)] {
            assert!(!cookie_is_valid(bad), "{bad}");
        }
    }

    #[test]
    fn only_the_hash_is_stored_and_it_differs_per_cookie() {
        let a = hash(&"a".repeat(64));
        assert_eq!(a.len(), 32);
        assert_ne!(a, hash(&"b".repeat(64)));
    }

    #[test]
    fn the_device_label_is_short_and_plain() {
        assert_eq!(label_of(&"x".repeat(200)).len(), 80);
        assert_eq!(label_of("Moz\nilla\t5.0"), "Mozilla5.0");
    }
}
