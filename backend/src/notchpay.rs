//! Notch Pay (Mobile Money): the only file that talks to it (decision 0005, docs/features/bundles-and-payments.md).
//!
//! Checked against the sandbox on 2026-12-22: `POST /payments` creates, `PUT /payments/{notch reference}`
//! charges, `GET /payments/{notch reference}` reads. Our own reference cannot be used to look a payment up.
//! The keys come from the environment and are never logged or sent anywhere but Notch Pay.

use std::{sync::Arc, time::Duration};

use ring::hmac;
use serde_json::{Value, json};

const BASE: &str = "https://api.notchpay.co";

pub struct NotchPay {
    http: reqwest::Client,
    base: String,
    public_key: String,
    private_key: String,
    hash_key: String,
}

#[derive(Debug, PartialEq, Eq)]
pub enum ProviderError {
    /// Notch Pay answered and said no (bad number, unknown payment, duplicate reference).
    Refused,
    /// No answer, or a server error: nothing was decided, try again later.
    Unreachable,
}

/// What a payment's status means for us.
#[derive(Debug, PartialEq, Eq, Clone, Copy)]
pub enum Outcome {
    Waiting,
    Paid,
    Failed,
    Expired,
}

impl Outcome {
    pub fn from_status(status: &str) -> Self {
        match status {
            "complete" | "completed" => Outcome::Paid,
            "failed" | "canceled" | "cancelled" | "rejected" => Outcome::Failed,
            "expired" => Outcome::Expired,
            _ => Outcome::Waiting,
        }
    }
}

/// A payment as Notch Pay reports it.
#[derive(Debug, PartialEq, Eq)]
pub struct Remote {
    pub outcome: Outcome,
    pub amount: i64,
    pub merchant_reference: String,
}

/// What a webhook tells us: which payment it is about and what happened.
#[derive(Debug, PartialEq, Eq)]
pub struct Event {
    pub kind: String,
    pub provider_ref: String,
}

impl NotchPay {
    pub fn new(public_key: String, private_key: String, hash_key: String) -> Option<Self> {
        Self::with_base(BASE.to_string(), public_key, private_key, hash_key)
    }

    fn with_base(
        base: String,
        public_key: String,
        private_key: String,
        hash_key: String,
    ) -> Option<Self> {
        crate::tls::install();
        // Same provider, passed explicitly because this client carries its own certificate roots.
        #[allow(deprecated)]
        let provider = rustls::crypto::ring::default_provider();
        let roots = rustls::RootCertStore {
            roots: webpki_roots::TLS_SERVER_ROOTS.to_vec(),
        };
        let tls = rustls::ClientConfig::builder_with_provider(Arc::new(provider))
            .with_safe_default_protocol_versions()
            .ok()?
            .with_root_certificates(roots)
            .with_no_client_auth();
        let http = reqwest::Client::builder()
            .use_preconfigured_tls(tls)
            .timeout(Duration::from_secs(15))
            .build()
            .ok()?;
        Some(Self {
            http,
            base,
            public_key,
            private_key,
            hash_key,
        })
    }

    /// Creates the payment and returns Notch Pay's own reference for it.
    pub async fn create(
        &self,
        reference: &str,
        amount: i32,
        description: &str,
        phone: &str,
    ) -> Result<String, ProviderError> {
        let body = json!({
            "amount": amount,
            "currency": "XAF",
            "reference": reference,
            "description": description,
            "customer": { "phone": phone },
        });
        let v = self
            .send(
                self.http
                    .post(format!("{}/payments", self.base))
                    .json(&body),
            )
            .await?;
        v["transaction"]["reference"]
            .as_str()
            .map(str::to_string)
            .ok_or(ProviderError::Unreachable)
    }

    /// Sends the prompt to the seller's phone (`cm.mtn` or `cm.orange`). Once per payment.
    pub async fn charge(
        &self,
        provider_ref: &str,
        channel: &str,
        phone: &str,
    ) -> Result<(), ProviderError> {
        let body = json!({ "channel": channel, "data": { "phone": phone } });
        self.send(
            self.http
                .put(format!("{}/payments/{provider_ref}", self.base))
                .json(&body),
        )
        .await
        .map(|_| ())
    }

    /// Asks Notch Pay what became of a payment. This, not a webhook, is what we believe.
    pub async fn fetch(&self, provider_ref: &str) -> Result<Remote, ProviderError> {
        let v = self
            .send(
                self.http
                    .get(format!("{}/payments/{provider_ref}", self.base))
                    .header("X-Grant", &self.private_key),
            )
            .await?;
        parse_remote(&v).ok_or(ProviderError::Unreachable)
    }

    /// True when the webhook really came from Notch Pay.
    pub fn signature_ok(&self, body: &[u8], header: &str) -> bool {
        signature_ok(&self.hash_key, body, header)
    }

    async fn send(&self, req: reqwest::RequestBuilder) -> Result<Value, ProviderError> {
        let res = req
            .header("Authorization", &self.public_key)
            .header("Accept", "application/json")
            .send()
            .await
            .map_err(|e| {
                tracing::warn!(error = %e.without_url(), "Notch Pay did not answer");
                ProviderError::Unreachable
            })?;
        let status = res.status();
        if status.is_server_error() {
            tracing::warn!(status = status.as_u16(), "Notch Pay server error");
            return Err(ProviderError::Unreachable);
        }
        if !status.is_success() {
            tracing::info!(status = status.as_u16(), "Notch Pay refused the request");
            return Err(ProviderError::Refused);
        }
        res.json::<Value>()
            .await
            .map_err(|_| ProviderError::Unreachable)
    }
}

/// Notch Pay signs the raw body with HMAC-SHA256 and the hash key; the header holds the hex result.
/// The comparison is constant-time (`ring`). Not yet checked against a webhook Notch Pay really sent.
pub fn signature_ok(hash_key: &str, body: &[u8], header: &str) -> bool {
    if hash_key.is_empty() {
        return false;
    }
    let header = header.trim();
    let hex = header.strip_prefix("sha256=").unwrap_or(header);
    let Some(sig) = from_hex(hex) else {
        return false;
    };
    let key = hmac::Key::new(hmac::HMAC_SHA256, hash_key.as_bytes());
    hmac::verify(&key, body, &sig).is_ok()
}

fn from_hex(s: &str) -> Option<Vec<u8>> {
    if s.is_empty() || s.len() % 2 != 0 || !s.is_ascii() {
        return None;
    }
    (0..s.len() / 2)
        .map(|i| u8::from_str_radix(&s[2 * i..2 * i + 2], 16).ok())
        .collect()
}

/// A payment object, as answered by `GET /payments/{reference}`.
pub fn parse_remote(v: &Value) -> Option<Remote> {
    let t = &v["transaction"];
    let amount = t["amount"].as_f64().filter(|a| a.fract() == 0.0)? as i64;
    Some(Remote {
        outcome: Outcome::from_status(t["status"].as_str()?),
        amount,
        merchant_reference: t["merchant_reference"].as_str()?.to_string(),
    })
}

/// The webhook body: `{ "event": "payment.complete", "data": { "reference": "trx..." } }`. The payment
/// may also sit under `data.transaction`; both are accepted until a real webhook has been seen.
pub fn parse_event(body: &[u8]) -> Option<Event> {
    let v: Value = serde_json::from_slice(body).ok()?;
    let kind = v["event"].as_str()?.to_string();
    let data = &v["data"];
    let provider_ref = data["reference"]
        .as_str()
        .or_else(|| data["transaction"]["reference"].as_str())
        .or_else(|| v["transaction"]["reference"].as_str())?
        .to_string();
    Some(Event { kind, provider_ref })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sign(key: &str, body: &[u8]) -> String {
        let k = hmac::Key::new(hmac::HMAC_SHA256, key.as_bytes());
        hmac::sign(&k, body)
            .as_ref()
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect()
    }

    #[test]
    fn a_good_signature_passes() {
        let body = br#"{"event":"payment.complete"}"#;
        assert!(signature_ok(
            "hsk_test.key",
            body,
            &sign("hsk_test.key", body)
        ));
        assert!(signature_ok(
            "hsk_test.key",
            body,
            &format!("sha256={}", sign("hsk_test.key", body))
        ));
    }

    #[test]
    fn a_wrong_key_changed_body_or_junk_is_refused() {
        let body = br#"{"event":"payment.complete"}"#;
        let good = sign("hsk_test.key", body);
        assert!(!signature_ok("other.key", body, &good));
        assert!(!signature_ok(
            "hsk_test.key",
            br#"{"event":"payment.failed"}"#,
            &good
        ));
        assert!(!signature_ok("hsk_test.key", body, ""));
        assert!(!signature_ok("hsk_test.key", body, "not hex"));
        assert!(!signature_ok("hsk_test.key", body, "abc"));
        assert!(
            !signature_ok("", body, &sign("", body)),
            "no key set means nothing is trusted"
        );
    }

    #[test]
    fn statuses_become_outcomes() {
        assert_eq!(Outcome::from_status("complete"), Outcome::Paid);
        assert_eq!(Outcome::from_status("failed"), Outcome::Failed);
        assert_eq!(Outcome::from_status("canceled"), Outcome::Failed);
        assert_eq!(Outcome::from_status("expired"), Outcome::Expired);
        assert_eq!(Outcome::from_status("pending"), Outcome::Waiting);
        assert_eq!(Outcome::from_status("processing"), Outcome::Waiting);
        assert_eq!(Outcome::from_status("something new"), Outcome::Waiting);
    }

    #[test]
    fn a_payment_object_is_read() {
        let v = json!({"transaction": {"amount": 1000, "status": "complete",
            "reference": "trx.test_1", "merchant_reference": "bndl_1"}});
        assert_eq!(
            parse_remote(&v),
            Some(Remote {
                outcome: Outcome::Paid,
                amount: 1000,
                merchant_reference: "bndl_1".into()
            })
        );
        assert_eq!(
            parse_remote(
                &json!({"transaction": {"amount": 10.5, "status": "complete",
            "merchant_reference": "b"}})
            ),
            None
        );
        assert_eq!(parse_remote(&json!({})), None);
    }

    #[test]
    fn a_webhook_body_is_read() {
        let a = parse_event(br#"{"event":"payment.complete","data":{"reference":"trx.1"}}"#);
        let b = parse_event(
            br#"{"event":"payment.failed","data":{"transaction":{"reference":"trx.2"}}}"#,
        );
        assert_eq!(
            a,
            Some(Event {
                kind: "payment.complete".into(),
                provider_ref: "trx.1".into()
            })
        );
        assert_eq!(
            b,
            Some(Event {
                kind: "payment.failed".into(),
                provider_ref: "trx.2".into()
            })
        );
        assert_eq!(parse_event(b"not json"), None);
        assert_eq!(
            parse_event(br#"{"event":"payment.complete","data":{}}"#),
            None
        );
    }

    #[test]
    fn the_client_builds_with_the_bundled_certificates() {
        assert!(NotchPay::new("pk".into(), "sk".into(), "hsk".into()).is_some());
    }
}
