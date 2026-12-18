//! The sign-in code exchange, token renewal and sign-out for a device, with the HttpOnly cookie.

use axum::{
    Json,
    extract::{State, rejection::JsonRejection},
    http::{HeaderMap, HeaderValue, StatusCode, header},
    response::{IntoResponse, Response},
};
use serde::Deserialize;

use crate::{
    error::ApiError,
    services::device_sessions::{self as service, Device, Tokens},
    state::AppState,
};

const COOKIE: &str = "agridirect_device";
const PATH: &str = "/api/v1/auth";
const DAYS_400: u32 = 400 * 24 * 3600;

#[derive(Deserialize)]
pub struct SessionRequest {
    code: String,
    code_verifier: String,
    redirect_uri: String,
}

fn parts(state: &AppState) -> Result<(&sqlx::PgPool, &Device), ApiError> {
    let db = state.db.as_ref().ok_or(ApiError::Unavailable)?;
    let dev = state.device.as_deref().ok_or(ApiError::Unavailable)?;
    Ok((db, dev))
}

/// The device cookie sent by the browser, if any.
fn cookie_of(headers: &HeaderMap) -> Option<String> {
    headers
        .get_all(header::COOKIE)
        .iter()
        .filter_map(|v| v.to_str().ok())
        .flat_map(|v| v.split(';'))
        .filter_map(|p| {
            p.trim()
                .strip_prefix(&format!("{COOKIE}="))
                .map(str::to_string)
        })
        .next()
}

fn set_cookie(value: &str, max_age: u32, secure: bool) -> HeaderValue {
    let secure = if secure { "; Secure" } else { "" };
    HeaderValue::from_str(&format!(
        "{COOKIE}={value}; Path={PATH}; Max-Age={max_age}; HttpOnly; SameSite=Lax{secure}"
    ))
    .expect("cookie header")
}

fn no_store(mut res: Response) -> Response {
    res.headers_mut()
        .insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    res
}

fn tokens_response(tokens: Tokens, cookie: Option<HeaderValue>) -> Response {
    let mut res = Json(tokens).into_response();
    if let Some(c) = cookie {
        res.headers_mut().append(header::SET_COOKIE, c);
    }
    no_store(res)
}

/// `POST /api/v1/auth/session`: trades the sign-in code for tokens and sets the device cookie.
pub async fn session(
    State(state): State<AppState>,
    headers: HeaderMap,
    body: Result<Json<SessionRequest>, JsonRejection>,
) -> Result<Response, ApiError> {
    let Json(req) = body.map_err(|_| ApiError::BadRequest("invalid_body"))?;
    let (db, dev) = parts(&state)?;
    let agent = headers
        .get(header::USER_AGENT)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    let (cookie, tokens) = service::create(
        db,
        dev,
        &req.code,
        &req.code_verifier,
        &req.redirect_uri,
        agent,
    )
    .await?;
    Ok(tokens_response(
        tokens,
        Some(set_cookie(&cookie, DAYS_400, dev.secure_cookie)),
    ))
}

/// `POST /api/v1/auth/refresh`: a new access token for the device in the cookie.
pub async fn refresh(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Response, ApiError> {
    let (db, dev) = parts(&state)?;
    let Some(cookie) = cookie_of(&headers) else {
        return Err(ApiError::Unauthorized);
    };
    match service::refresh(db, dev, &cookie).await {
        // Keep the cookie fresh for another 400 days while the device is in use.
        Ok(tokens) => Ok(tokens_response(
            tokens,
            Some(set_cookie(&cookie, DAYS_400, dev.secure_cookie)),
        )),
        // The session is over: also remove the cookie from the browser.
        Err(ApiError::Unauthorized) => {
            let mut res = ApiError::Unauthorized.into_response();
            res.headers_mut()
                .append(header::SET_COOKIE, set_cookie("", 0, dev.secure_cookie));
            Ok(no_store(res))
        }
        Err(e) => Err(e),
    }
}

/// `POST /api/v1/auth/logout`: ends this device's session. Always 204.
pub async fn logout(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Response, ApiError> {
    let (db, dev) = parts(&state)?;
    if let Some(cookie) = cookie_of(&headers) {
        service::logout(db, dev, &cookie).await?;
    }
    let mut res = StatusCode::NO_CONTENT.into_response();
    res.headers_mut()
        .append(header::SET_COOKIE, set_cookie("", 0, dev.secure_cookie));
    Ok(res)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_device_cookie_is_found_among_others() {
        let mut h = HeaderMap::new();
        h.insert(
            header::COOKIE,
            HeaderValue::from_static("a=1; agridirect_device=abc123; b=2"),
        );
        assert_eq!(cookie_of(&h).as_deref(), Some("abc123"));
        assert_eq!(cookie_of(&HeaderMap::new()), None);
    }

    #[test]
    fn the_cookie_is_http_only_and_limited_to_the_auth_path() {
        let c = set_cookie("v", 100, true);
        let s = c.to_str().unwrap();
        assert!(s.contains("HttpOnly") && s.contains("SameSite=Lax") && s.contains("Secure"));
        assert!(s.contains("Path=/api/v1/auth"));
        assert!(
            !set_cookie("v", 100, false)
                .to_str()
                .unwrap()
                .contains("Secure")
        );
    }
}
