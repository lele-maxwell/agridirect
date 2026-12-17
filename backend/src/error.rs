//! API errors, always answered as `{ "error": { "code", "message_key" } }` so the app can
//! show the message in English or French from its own texts.

use axum::{
    Json,
    http::StatusCode,
    response::{IntoResponse, Response},
};
use serde::Serialize;

#[derive(Debug)]
pub enum ApiError {
    /// The request is wrong in a way the caller can fix.
    BadRequest(&'static str),
    NotFound,
    /// No valid token: sign in first.
    Unauthorized,
    /// Signed in, but not allowed to do this.
    Forbidden,
    /// The thing already exists (for example the person is already registered).
    Conflict(&'static str),
    /// No database connection (or it failed): try again later.
    Unavailable,
    Internal,
}

#[derive(Serialize)]
struct Body {
    error: Detail,
}

#[derive(Serialize)]
struct Detail {
    code: &'static str,
    message_key: &'static str,
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let (status, code, message_key) = match self {
            ApiError::BadRequest(code) => (StatusCode::BAD_REQUEST, code, "error.badRequest"),
            ApiError::NotFound => (StatusCode::NOT_FOUND, "not_found", "error.notFound"),
            ApiError::Unauthorized => (
                StatusCode::UNAUTHORIZED,
                "unauthorized",
                "error.unauthorized",
            ),
            ApiError::Forbidden => (StatusCode::FORBIDDEN, "forbidden", "error.forbidden"),
            ApiError::Conflict(code) => (StatusCode::CONFLICT, code, "error.conflict"),
            ApiError::Unavailable => (
                StatusCode::SERVICE_UNAVAILABLE,
                "unavailable",
                "error.unavailable",
            ),
            ApiError::Internal => (
                StatusCode::INTERNAL_SERVER_ERROR,
                "internal",
                "error.internal",
            ),
        };
        (
            status,
            Json(Body {
                error: Detail { code, message_key },
            }),
        )
            .into_response()
    }
}

impl From<sqlx::Error> for ApiError {
    fn from(err: sqlx::Error) -> Self {
        tracing::error!(error = %err, "database error");
        ApiError::Internal
    }
}
