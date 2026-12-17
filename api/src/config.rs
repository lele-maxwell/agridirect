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
        Ok(Self {
            addr: SocketAddr::new(IpAddr::V4(Ipv4Addr::UNSPECIFIED), port),
            database_url,
        })
    }
}
