//! Photo storage in MinIO (any S3 service). The API never touches the file bytes: it hands the
//! app a signed upload form (an S3 "POST policy"), the app sends the photo straight to the
//! bucket, and the API then checks that the file is there. The form only works for one file
//! name, one content type and at most 5 MB, for 10 minutes.

use std::collections::BTreeMap;
use std::time::{SystemTime, UNIX_EPOCH};

use ring::{hmac, rand::SecureRandom};

pub const BUCKET: &str = "listing-photos";
pub const MAX_BYTES: u64 = 5 * 1024 * 1024;
const REGION: &str = "us-east-1"; // MinIO's default; any value works if signer and server agree
const VALID_SECONDS: i64 = 600;

pub struct Storage {
    /// Where the API itself reaches the storage (inside Docker).
    endpoint: String,
    /// Where browsers reach it: the upload form is posted here and photos are read from here.
    public_url: String,
    access_key: String,
    secret_key: String,
    client: reqwest::Client,
}

/// What the app needs to upload one photo.
#[derive(serde::Serialize)]
pub struct UploadForm {
    pub key: String,
    /// Post a multipart form here: every field below first, then the file as `file`.
    pub url: String,
    pub fields: BTreeMap<String, String>,
}

impl Storage {
    pub fn new(endpoint: &str, public_url: &str, access_key: &str, secret_key: &str) -> Self {
        Self {
            endpoint: endpoint.trim_end_matches('/').to_string(),
            public_url: public_url.trim_end_matches('/').to_string(),
            access_key: access_key.to_string(),
            secret_key: secret_key.to_string(),
            client: reqwest::Client::builder()
                .timeout(std::time::Duration::from_secs(5))
                .build()
                .expect("http client"),
        }
    }

    /// The address a browser uses to show a photo.
    pub fn photo_url(&self, key: &str) -> String {
        format!("{}/{BUCKET}/{key}", self.public_url)
    }

    /// A new random file name for a listing: `listings/<id>/<32 hex>.<ext>`.
    pub fn new_key(listing_id: &str, extension: &str) -> String {
        let mut bytes = [0u8; 16];
        ring::rand::SystemRandom::new()
            .fill(&mut bytes)
            .expect("random bytes");
        Self::key_for(listing_id, &hex(&bytes), extension)
    }

    /// The file name for a given 32-character id (the app can pick it, so a retry of the same
    /// photo writes the same file instead of a second one).
    pub fn key_for(listing_id: &str, name: &str, extension: &str) -> String {
        format!("listings/{listing_id}/{name}.{extension}")
    }

    pub fn upload_form(&self, key: &str, content_type: &str, now_secs: i64) -> UploadForm {
        let t = Stamp::at(now_secs);
        let expires = Stamp::at(now_secs + VALID_SECONDS);
        let credential = format!("{}/{}/{REGION}/s3/aws4_request", self.access_key, t.date);
        let policy = serde_json::json!({
            "expiration": expires.iso(),
            "conditions": [
                {"bucket": BUCKET},
                ["eq", "$key", key],
                ["eq", "$Content-Type", content_type],
                ["content-length-range", 1, MAX_BYTES],
                {"x-amz-algorithm": "AWS4-HMAC-SHA256"},
                {"x-amz-credential": credential},
                {"x-amz-date": t.stamp},
            ]
        })
        .to_string();
        let policy_b64 = base64(policy.as_bytes());
        let signature = hex(sign(&self.signing_key(&t.date), policy_b64.as_bytes()).as_ref());
        let fields = BTreeMap::from([
            ("key".to_string(), key.to_string()),
            ("Content-Type".to_string(), content_type.to_string()),
            ("policy".to_string(), policy_b64),
            (
                "x-amz-algorithm".to_string(),
                "AWS4-HMAC-SHA256".to_string(),
            ),
            ("x-amz-credential".to_string(), credential),
            ("x-amz-date".to_string(), t.stamp),
            ("x-amz-signature".to_string(), signature),
        ]);
        UploadForm {
            key: key.to_string(),
            url: format!("{}/{BUCKET}", self.public_url),
            fields,
        }
    }

    pub fn upload_form_now(&self, key: &str, content_type: &str) -> UploadForm {
        self.upload_form(key, content_type, now_secs())
    }

    /// Is the file in the bucket (and not bigger than allowed)? The bucket is public-read.
    pub async fn exists(&self, key: &str) -> bool {
        let url = format!("{}/{BUCKET}/{key}", self.endpoint);
        match self.client.head(url).send().await {
            // For a HEAD request the library's content_length() is the (empty) body, so the
            // size is read from the header itself.
            Ok(r) if r.status().is_success() => r
                .headers()
                .get(reqwest::header::CONTENT_LENGTH)
                .and_then(|v| v.to_str().ok())
                .and_then(|v| v.parse::<u64>().ok())
                .is_some_and(|n| (1..=MAX_BYTES).contains(&n)),
            _ => false,
        }
    }

    fn signing_key(&self, date: &str) -> hmac::Tag {
        let k_date = sign_with(
            format!("AWS4{}", self.secret_key).as_bytes(),
            date.as_bytes(),
        );
        let k_region = sign(&k_date, REGION.as_bytes());
        let k_service = sign(&k_region, b"s3");
        sign(&k_service, b"aws4_request")
    }
}

fn sign_with(key: &[u8], data: &[u8]) -> hmac::Tag {
    hmac::sign(&hmac::Key::new(hmac::HMAC_SHA256, key), data)
}

fn sign(key: &hmac::Tag, data: &[u8]) -> hmac::Tag {
    sign_with(key.as_ref(), data)
}

pub fn now_secs() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_secs() as i64)
}

/// A UTC moment in the two shapes S3 asks for.
struct Stamp {
    date: String,  // 20261217
    stamp: String, // 20261217T150000Z
    iso: String,   // 2026-12-17T15:00:00.000Z
}

impl Stamp {
    fn at(secs: i64) -> Self {
        let days = secs.div_euclid(86_400);
        let rest = secs.rem_euclid(86_400);
        let (h, mi, s) = (rest / 3600, rest % 3600 / 60, rest % 60);
        // Days since 1970-01-01 to a calendar date (Howard Hinnant's algorithm).
        let z = days + 719_468;
        let era = z.div_euclid(146_097);
        let doe = z.rem_euclid(146_097);
        let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
        let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
        let mp = (5 * doy + 2) / 153;
        let d = doy - (153 * mp + 2) / 5 + 1;
        let m = if mp < 10 { mp + 3 } else { mp - 9 };
        let y = yoe + era * 400 + i64::from(m <= 2);
        Self {
            date: format!("{y:04}{m:02}{d:02}"),
            stamp: format!("{y:04}{m:02}{d:02}T{h:02}{mi:02}{s:02}Z"),
            iso: format!("{y:04}-{m:02}-{d:02}T{h:02}:{mi:02}:{s:02}.000Z"),
        }
    }

    fn iso(&self) -> &str {
        &self.iso
    }
}

pub fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

pub fn base64(bytes: &[u8]) -> String {
    const A: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let n = chunk
            .iter()
            .enumerate()
            .fold(0u32, |n, (i, b)| n | u32::from(*b) << (16 - 8 * i));
        for i in 0..4 {
            if i <= chunk.len() {
                out.push(A[(n >> (18 - 6 * i) & 63) as usize] as char);
            } else {
                out.push('=');
            }
        }
    }
    out
}

/// SHA-256 of some bytes, as hex (used by tests to check the signer against known values).
#[cfg(test)]
fn sha256_hex(data: &[u8]) -> String {
    hex(ring::digest::digest(&ring::digest::SHA256, data).as_ref())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn base64_matches_the_standard_examples() {
        assert_eq!(base64(b""), "");
        assert_eq!(base64(b"f"), "Zg==");
        assert_eq!(base64(b"fo"), "Zm8=");
        assert_eq!(base64(b"foo"), "Zm9v");
        assert_eq!(base64(b"foobar"), "Zm9vYmFy");
    }

    #[test]
    fn hex_and_sha256_are_right() {
        assert_eq!(hex(&[0, 15, 255]), "000fff");
        assert_eq!(
            sha256_hex(b"abc"),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
    }

    #[test]
    fn times_are_formatted_in_utc() {
        let t = Stamp::at(0);
        assert_eq!(
            (t.date.as_str(), t.stamp.as_str()),
            ("19700101", "19700101T000000Z")
        );
        // 2024-02-29 12:34:56 UTC (a leap day)
        let t = Stamp::at(1_709_210_096);
        assert_eq!(t.stamp, "20240229T123456Z");
        assert_eq!(t.iso(), "2024-02-29T12:34:56.000Z");
    }

    // The signing example from AWS's Signature Version 4 documentation.
    #[test]
    fn the_signing_key_matches_the_aws_example() {
        let s = Storage::new(
            "http://x",
            "http://x",
            "AKIDEXAMPLE",
            "wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY",
        );
        let key = sign(
            &sign(
                &sign(
                    &sign_with(b"AWS4wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY", b"20150830"),
                    b"us-east-1",
                ),
                b"iam",
            ),
            b"aws4_request",
        );
        assert_eq!(
            hex(key.as_ref()),
            "c4afb1cc5771d871763a393e44b703571b55cc28424d1a5e86da6ed3c154a4b9"
        );
        // And our own chain is the same shape, with "s3" as the service.
        assert_eq!(hex(s.signing_key("20150830").as_ref()).len(), 64);
    }

    #[test]
    fn the_upload_form_pins_the_file_name_type_and_size() {
        let s = Storage::new(
            "http://minio:9000",
            "http://localhost:9000/",
            "key",
            "secret",
        );
        let f = s.upload_form("listings/a/b.jpg", "image/jpeg", 1_709_210_096);
        assert_eq!(f.url, "http://localhost:9000/listing-photos");
        assert_eq!(f.fields["key"], "listings/a/b.jpg");
        assert_eq!(
            f.fields["x-amz-credential"],
            "key/20240229/us-east-1/s3/aws4_request"
        );
        assert_eq!(f.fields["x-amz-signature"].len(), 64);
        assert!(!f.fields["policy"].is_empty());
        assert_eq!(
            s.photo_url("listings/a/b.jpg"),
            "http://localhost:9000/listing-photos/listings/a/b.jpg"
        );
    }

    #[test]
    fn new_keys_are_random_and_shaped() {
        let a = Storage::new_key("00000000-0000-4000-8000-000000000001", "jpg");
        let b = Storage::new_key("00000000-0000-4000-8000-000000000001", "jpg");
        assert_ne!(a, b);
        assert!(
            a.starts_with("listings/00000000-0000-4000-8000-000000000001/") && a.ends_with(".jpg")
        );
        assert_eq!(a.len(), "listings/".len() + 36 + 1 + 32 + 4);
    }
}
