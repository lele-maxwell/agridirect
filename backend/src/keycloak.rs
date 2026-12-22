//! Talking to Keycloak's token endpoint from the API: trade a sign-in code for tokens, renew a
//! token, and end a session. The app's Keycloak client is public (PKCE), so no secret is sent.

use std::time::Duration;

use serde::Deserialize;

pub struct TokenClient {
    token_url: String,
    logout_url: String,
    client_id: String,
    http: reqwest::Client,
}

/// What Keycloak gave back.
#[derive(Debug, Deserialize)]
pub struct Grant {
    pub access_token: String,
    pub refresh_token: String,
    #[serde(default)]
    pub id_token: String,
    pub expires_in: u64,
}

#[derive(Debug, PartialEq, Eq)]
pub enum TokenError {
    /// Keycloak said no (a used or wrong code, or a session that ended).
    Refused,
    /// Keycloak could not be reached or answered with an error of its own.
    Unreachable,
}

impl TokenClient {
    /// `realm_url` is the realm as the API reaches it (inside Docker).
    pub fn new(realm_url: &str, client_id: &str) -> Self {
        let base = format!(
            "{}/protocol/openid-connect",
            realm_url.trim_end_matches('/')
        );
        crate::tls::install();
        Self {
            token_url: format!("{base}/token"),
            logout_url: format!("{base}/logout"),
            client_id: client_id.to_string(),
            http: reqwest::Client::builder()
                .timeout(Duration::from_secs(8))
                .build()
                .expect("http client"),
        }
    }

    async fn post(
        &self,
        url: &str,
        fields: &[(&str, &str)],
    ) -> Result<reqwest::Response, TokenError> {
        let body = form(&[&[("client_id", self.client_id.as_str())], fields].concat());
        self.http
            .post(url)
            .header("content-type", "application/x-www-form-urlencoded")
            .body(body)
            .send()
            .await
            .map_err(|_| TokenError::Unreachable)
    }

    async fn grant(&self, fields: &[(&str, &str)]) -> Result<Grant, TokenError> {
        let res = self.post(&self.token_url, fields).await?;
        match res.status().as_u16() {
            200 => res.json().await.map_err(|_| TokenError::Unreachable),
            400..=403 => Err(TokenError::Refused),
            _ => Err(TokenError::Unreachable),
        }
    }

    pub async fn exchange(
        &self,
        code: &str,
        verifier: &str,
        redirect_uri: &str,
    ) -> Result<Grant, TokenError> {
        self.grant(&[
            ("grant_type", "authorization_code"),
            ("code", code),
            ("code_verifier", verifier),
            ("redirect_uri", redirect_uri),
        ])
        .await
    }

    pub async fn refresh(&self, refresh_token: &str) -> Result<Grant, TokenError> {
        self.grant(&[
            ("grant_type", "refresh_token"),
            ("refresh_token", refresh_token),
        ])
        .await
    }

    /// Ends the session at Keycloak. Best effort: the caller revokes its own copy anyway.
    pub async fn end_session(&self, refresh_token: &str) {
        let _ = self
            .post(&self.logout_url, &[("refresh_token", refresh_token)])
            .await;
    }
}

/// `a=b&c=d` with every value percent-encoded.
fn form(fields: &[(&str, &str)]) -> String {
    fields
        .iter()
        .map(|(k, v)| format!("{}={}", encode(k), encode(v)))
        .collect::<Vec<_>>()
        .join("&")
}

fn encode(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                (b as char).to_string()
            }
            _ => format!("%{b:02X}"),
        })
        .collect()
}

/// The `sub` (user id) inside a token Keycloak just issued to us. The token is not verified here:
/// it came straight from Keycloak over the private network, and the id is only stored.
pub fn subject_of(token: &str) -> Option<String> {
    let payload = token.split('.').nth(1)?;
    let bytes = b64url_decode(payload)?;
    let v: serde_json::Value = serde_json::from_slice(&bytes).ok()?;
    v.get("sub")?.as_str().map(str::to_string)
}

fn b64url_decode(s: &str) -> Option<Vec<u8>> {
    let mut out = Vec::with_capacity(s.len() * 3 / 4);
    let (mut acc, mut bits) = (0u32, 0u32);
    for c in s.trim_end_matches('=').bytes() {
        let v = match c {
            b'A'..=b'Z' => c - b'A',
            b'a'..=b'z' => c - b'a' + 26,
            b'0'..=b'9' => c - b'0' + 52,
            b'-' | b'+' => 62,
            b'_' | b'/' => 63,
            _ => return None,
        };
        acc = (acc << 6) | u32::from(v);
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push((acc >> bits) as u8);
            acc &= (1 << bits) - 1;
        }
    }
    Some(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn form_values_are_percent_encoded() {
        assert_eq!(
            form(&[
                ("redirect_uri", "http://localhost:8080/"),
                ("code", "a b&c=d")
            ]),
            "redirect_uri=http%3A%2F%2Flocalhost%3A8080%2F&code=a%20b%26c%3Dd"
        );
    }

    #[test]
    fn the_subject_is_read_from_a_token() {
        // header.payload.signature with payload {"sub":"abc-123","x":1}
        let payload = "eyJzdWIiOiJhYmMtMTIzIiwieCI6MX0";
        assert_eq!(
            subject_of(&format!("h.{payload}.s")).as_deref(),
            Some("abc-123")
        );
        assert_eq!(subject_of("nonsense"), None);
        assert_eq!(subject_of("h.!!!.s"), None);
    }
}
