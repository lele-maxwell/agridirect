//! Which URL goes to which handler. Product routes live under `/api/v1`.

use axum::{
    Router, middleware,
    routing::{delete, get, post, put},
};

use crate::{
    cors::{AllowedOrigins, allow_listed_origins},
    handlers,
    state::AppState,
};

pub fn router(state: AppState, origins: AllowedOrigins) -> Router {
    Router::new()
        .route("/health", get(handlers::health::health))
        .route("/ready", get(handlers::health::ready))
        // Same checks through the public proxy (Caddy sends /api/* here unchanged).
        .route("/api/health", get(handlers::health::health))
        .route("/api/ready", get(handlers::health::ready))
        // Device sign-in: the code exchange, renewal and sign-out, with the HttpOnly cookie.
        .route("/api/v1/auth/session", post(handlers::device_auth::session))
        .route("/api/v1/auth/refresh", post(handlers::device_auth::refresh))
        .route("/api/v1/auth/logout", post(handlers::device_auth::logout))
        // Signed in.
        .route("/api/v1/admin/stale-listings", get(handlers::stale::list))
        .route(
            "/api/v1/admin/listings/{id}/remind",
            post(handlers::stale::remind),
        )
        .route("/api/v1/admin/overview", get(handlers::overview::overview))
        .route("/api/v1/reports", post(handlers::reports::create))
        .route("/api/v1/admin/reports", get(handlers::reports::list))
        .route(
            "/api/v1/admin/reports/{id}/dismiss",
            post(handlers::reports::dismiss),
        )
        .route(
            "/api/v1/admin/reports/{id}/hide",
            post(handlers::reports::hide),
        )
        .route(
            "/api/v1/admin/reports/{id}/suspend",
            post(handlers::reports::suspend),
        )
        .route("/api/v1/me", get(handlers::me::me))
        .route("/api/v1/me/shop", put(handlers::me::edit_shop))
        .route(
            "/api/v1/me/registration",
            post(handlers::me::register).put(handlers::me::edit_registration),
        )
        .route(
            "/api/v1/me/listings",
            get(handlers::my_listings::list).post(handlers::my_listings::create),
        )
        .route(
            "/api/v1/me/listings/{id}",
            put(handlers::my_listings::update).delete(handlers::listing_actions::delete),
        )
        .route(
            "/api/v1/me/listings/{id}/action",
            post(handlers::listing_actions::act),
        )
        .route("/api/v1/me/quota", get(handlers::my_listings::quota))
        .route(
            "/api/v1/me/listings/{id}/submit",
            post(handlers::my_listings::submit),
        )
        .route(
            "/api/v1/me/listings/{id}/photos/upload",
            post(handlers::my_listings::photo_upload),
        )
        .route(
            "/api/v1/me/listings/{id}/photos",
            post(handlers::my_listings::photo_add),
        )
        .route(
            "/api/v1/me/listings/{id}/photos/{photo_id}",
            delete(handlers::my_listings::photo_remove),
        )
        // Buyers: log a Call or WhatsApp tap and get the seller's number. Sellers: who contacted them.
        .route("/api/v1/contact-requests", post(handlers::contacts::create))
        .route("/api/v1/me/requests", get(handlers::contacts::mine))
        .route("/api/v1/bundles/offer", get(handlers::bundles::offer))
        .route("/api/v1/bundles/purchases", post(handlers::bundles::start))
        .route(
            "/api/v1/bundles/purchases/{id}",
            get(handlers::bundles::status),
        )
        // Notch Pay calls this without a sign-in; the signature is the proof.
        .route(
            "/api/v1/webhooks/notchpay",
            post(handlers::bundles::webhook),
        )
        .route("/api/v1/admin/bundles", get(handlers::bundles::admin_list))
        .route("/api/v1/me/alerts", get(handlers::alerts::list))
        .route("/api/v1/me/alerts/seen", post(handlers::alerts::seen))
        // Admins only: the review queue of new sellers.
        .route("/api/v1/admin/sellers", get(handlers::admin::sellers))
        .route(
            "/api/v1/admin/sellers/{id}/approve",
            post(handlers::admin::approve),
        )
        .route(
            "/api/v1/admin/sellers/{id}/reject",
            post(handlers::admin::reject),
        )
        .route(
            "/api/v1/admin/sellers/{id}/changes",
            post(handlers::admin::changes),
        )
        .route(
            "/api/v1/me/photo/upload",
            post(handlers::seller_media::photo_upload),
        )
        .route(
            "/api/v1/me/photo",
            post(handlers::seller_media::photo_add).delete(handlers::seller_media::photo_remove),
        )
        .route(
            "/api/v1/me/certificate/upload",
            post(handlers::seller_media::certificate_upload),
        )
        .route(
            "/api/v1/me/certificate",
            post(handlers::seller_media::certificate_add),
        )
        .route(
            "/api/v1/admin/sellers/{id}/certificate",
            get(handlers::seller_media::certificate_link),
        )
        .route("/api/v1/admin/users", get(handlers::admin_users::users))
        .route(
            "/api/v1/admin/users/{id}/suspend",
            post(handlers::admin_users::suspend),
        )
        .route(
            "/api/v1/admin/users/{id}/reactivate",
            post(handlers::admin_users::reactivate),
        )
        .route(
            "/api/v1/admin/activity",
            get(handlers::admin_users::activity),
        )
        .route("/api/v1/admin/requests", get(handlers::contacts::all))
        .route("/api/v1/admin/listings", get(handlers::admin::listings))
        .route(
            "/api/v1/admin/listings/{id}/approve",
            post(handlers::admin::approve_listing),
        )
        .route(
            "/api/v1/admin/listings/{id}/reject",
            post(handlers::admin::reject_listing),
        )
        // Public, read-only: what buyers see.
        .route(
            "/api/v1/admin/updates",
            get(handlers::team_updates::list).post(handlers::team_updates::post),
        )
        .route(
            "/api/v1/admin/updates/{id}",
            delete(handlers::team_updates::remove),
        )
        .route(
            "/api/v1/admin/rules",
            get(handlers::rules::get).put(handlers::rules::save),
        )
        .route("/api/v1/prices", get(handlers::market_prices::public))
        .route(
            "/api/v1/admin/prices",
            get(handlers::market_prices::admin)
                .put(handlers::market_prices::publish)
                .post(handlers::market_prices::add_product),
        )
        .route("/api/v1/catalog", get(handlers::catalog::public))
        .route("/api/v1/admin/catalog", get(handlers::catalog::admin))
        .route(
            "/api/v1/admin/categories",
            post(handlers::catalog::add_category),
        )
        .route(
            "/api/v1/admin/categories/{slug}/active",
            put(handlers::catalog::set_category),
        )
        .route(
            "/api/v1/admin/regions/{slug}/active",
            put(handlers::catalog::set_region),
        )
        .route("/api/v1/listings", get(handlers::listings::list))
        .route("/api/v1/listings/{id}", get(handlers::listings::listing))
        .route("/api/v1/listings/{id}/view", post(handlers::listings::view))
        .route("/api/v1/sellers/{id}", get(handlers::listings::seller))
        .route(
            "/api/v1/sellers/{id}/listings",
            get(handlers::listings::seller_listings),
        )
        .layer(middleware::from_fn_with_state(
            origins,
            allow_listed_origins,
        ))
        .with_state(state)
}
