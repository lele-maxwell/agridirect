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
        Ok(Self {
            addr: SocketAddr::new(IpAddr::V4(Ipv4Addr::UNSPECIFIED), port),
            database_url,
            seed_demo_data,
            cors_allow_origins,
        })
    }
}
