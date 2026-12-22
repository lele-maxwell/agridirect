//! Settings, read from environment variables only (see `.env.example`).

use std::net::{IpAddr, Ipv4Addr, SocketAddr};

/// Version baked in at build time (`AGRIDIRECT_VERSION`), "dev" on your computer.
pub const VERSION: &str = match option_env!("AGRIDIRECT_VERSION") {
    Some(v) => v,
    None => "dev",
};

pub struct Config {
    pub addr: SocketAddr,
    /// PostgreSQL connection string. When missing, the API starts without a
    /// database (only `/health` works), which is how the CI smoke test runs it.
    pub database_url: Option<String>,
    /// `SEED_DEMO_DATA=true` loads the fictional demo sellers and listings. Development only.
    pub seed_demo_data: bool,
    /// Origins allowed to read the public API from another address (development only).
    pub cors_allow_origins: String,
    /// Keycloak realm address as the API reaches it (inside Docker). Without it nobody can sign in.
    pub keycloak_issuer_url: Option<String>,
    /// The `iss` a token must carry: the address users reach Keycloak at. Defaults to the one above.
    pub keycloak_token_issuer: Option<String>,
    /// The app's Keycloak client: tokens issued to any other client are refused.
    pub keycloak_client_id: String,
    /// Photo storage (MinIO): where the API reaches it, where browsers reach it, and the keys.
    pub s3: Option<S3Config>,
    /// Key that encrypts the device refresh tokens kept in the database (64 hex characters).
    pub device_key: Option<[u8; 32]>,
    /// Mark the device cookie `Secure` (set when the site is served over https).
    pub cookie_secure: bool,
    /// Notch Pay keys (public, private, hash). Without all three, bundles are switched off.
    pub notchpay: Option<(String, String, String)>,
}

pub struct S3Config {
    pub endpoint: String,
    pub public_url: String,
    pub access_key: String,
    pub secret_key: String,
}

impl Config {
    pub fn from_env() -> Result<Self, String> {
        let port = match std::env::var("PORT") {
            Ok(p) => p
                .parse::<u16>()
                .map_err(|_| format!("PORT must be a number, got {p:?}"))?,
            Err(_) => 3000,
        };
        let database_url = std::env::var("DATABASE_URL").ok().filter(|s| !s.is_empty());
        let seed_demo_data = std::env::var("SEED_DEMO_DATA").is_ok_and(|v| v == "true");
        let cors_allow_origins = std::env::var("CORS_ALLOW_ORIGINS").unwrap_or_default();
        let var = |name: &str| std::env::var(name).ok().filter(|s| !s.is_empty());
        let keycloak_issuer_url = var("KEYCLOAK_ISSUER_URL");
        let keycloak_token_issuer = var("KEYCLOAK_TOKEN_ISSUER");
        let keycloak_client_id =
            var("KEYCLOAK_CLIENT_ID").unwrap_or_else(|| "agridirect-frontend".to_string());
        let s3 = match (
            var("S3_ENDPOINT"),
            var("S3_PUBLIC_URL"),
            var("S3_ACCESS_KEY"),
            var("S3_SECRET_KEY"),
        ) {
            (Some(endpoint), Some(public_url), Some(access_key), Some(secret_key)) => {
                Some(S3Config {
                    endpoint,
                    public_url,
                    access_key,
                    secret_key,
                })
            }
            _ => None,
        };
        let device_key = match var("DEVICE_TOKEN_KEY") {
            Some(k) => Some(
                crate::sealing::key_from_hex(&k)
                    .ok_or("DEVICE_TOKEN_KEY must be 64 hex characters (openssl rand -hex 32)")?,
            ),
            None => None,
        };
        let cookie_secure = var("COOKIE_SECURE").is_some_and(|v| v == "true");
        let notchpay = match (
            var("NOTCHPAY_PUBLIC_KEY"),
            var("NOTCHPAY_PRIVATE_KEY"),
            var("NOTCHPAY_HASH_KEY"),
        ) {
            (Some(public), Some(private), Some(hash)) => Some((public, private, hash)),
            _ => None,
        };
        Ok(Self {
            addr: SocketAddr::new(IpAddr::V4(Ipv4Addr::UNSPECIFIED), port),
            database_url,
            seed_demo_data,
            cors_allow_origins,
            keycloak_issuer_url,
            keycloak_token_issuer,
            keycloak_client_id,
            s3,
            device_key,
            cookie_secure,
            notchpay,
        })
    }
}
