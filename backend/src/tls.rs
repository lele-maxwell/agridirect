//! The TLS provider every HTTP client in this program uses (rustls with `ring`).
//!
//! reqwest is built without a default provider (aws-lc is not allowed, see Cargo.toml), so one is
//! installed here before any client is made. Calling it again is harmless.

use std::sync::Once;

pub fn install() {
    static ONCE: Once = Once::new();
    ONCE.call_once(|| {
        // Deprecated only for lacking post-quantum key exchange; fine for our few calls.
        #[allow(deprecated)]
        let provider = rustls::crypto::ring::default_provider();
        // Err means another provider is already installed, which is just as good.
        let _ = provider.install_default();
    });
}
