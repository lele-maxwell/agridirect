//! Looking at, listing and deleting files that are already in storage.

use super::{MAX_BYTES, Stamp, Storage, now_secs};

/// What a check of an uploaded file found.
#[derive(Debug, PartialEq, Eq)]
pub enum Found {
    /// A photo of the kind its name says, of this many bytes.
    Photo(u64),
    /// Something else, or too big.
    NotPhoto,
    Missing,
}

/// Storage did not answer, or answered with something unexpected.
#[derive(Debug)]
pub struct StorageDown;

impl From<StorageDown> for crate::error::ApiError {
    /// "Try again later": the app keeps the photo and sends it again.
    fn from(_: StorageDown) -> Self {
        Self::Unavailable
    }
}

/// One page of a bucket's files, in name order.
pub struct Page {
    pub files: Vec<File>,
    pub more: bool,
}

#[derive(Debug, PartialEq, Eq)]
pub struct File {
    pub key: String,
    /// As storage writes it: 2026-12-23T11:25:19.975Z
    pub modified: String,
}

impl File {
    /// Was it stored more than this many seconds ago? The two times have the same shape, so they
    /// compare as text.
    pub fn older_than(&self, now: i64, seconds: i64) -> bool {
        self.modified.len() == 24 && self.modified.as_str() < Stamp::at(now - seconds).iso()
    }
}

impl Storage {
    /// Reads the first bytes of a file and says whether it is the photo its name promises.
    pub async fn check_photo(&self, bucket: &str, key: &str) -> Result<Found, StorageDown> {
        let url = self.presign("GET", &self.endpoint, bucket, key, now_secs(), 60);
        let res = self
            .client
            .get(url)
            .header(reqwest::header::RANGE, "bytes=0-15")
            .send()
            .await
            .map_err(|_| StorageDown)?;
        match res.status().as_u16() {
            206 => {}
            404 => return Ok(Found::Missing),
            416 => return Ok(Found::NotPhoto), // an empty file
            _ => return Err(StorageDown),
        }
        // "bytes 0-15/41909": the last number is the size of the whole file.
        let size = res
            .headers()
            .get(reqwest::header::CONTENT_RANGE)
            .and_then(|v| v.to_str().ok())
            .and_then(|v| v.rsplit('/').next())
            .and_then(|v| v.parse::<u64>().ok())
            .ok_or(StorageDown)?;
        let start = res.bytes().await.map_err(|_| StorageDown)?;
        let wanted = key.rsplit('.').next().unwrap_or_default();
        if size <= MAX_BYTES && photo_kind(&start) == Some(wanted) {
            Ok(Found::Photo(size))
        } else {
            Ok(Found::NotPhoto)
        }
    }

    /// Up to 1000 files of a bucket, those after `after` in name order.
    pub async fn list(&self, bucket: &str, after: &str) -> Result<Page, StorageDown> {
        let extra = format!("&list-type=2&start-after={}", percent(after));
        let url = self.presign_path(
            "GET",
            &self.endpoint,
            &format!("/{bucket}"),
            &extra,
            now_secs(),
            60,
        );
        let res = self.client.get(url).send().await.map_err(|_| StorageDown)?;
        if !res.status().is_success() {
            return Err(StorageDown);
        }
        parse_page(&res.text().await.map_err(|_| StorageDown)?).ok_or(StorageDown)
    }

    pub async fn delete(&self, bucket: &str, key: &str) -> Result<(), StorageDown> {
        let url = self.presign("DELETE", &self.endpoint, bucket, key, now_secs(), 60);
        match self.client.delete(url).send().await {
            Ok(r) if r.status().is_success() => Ok(()),
            _ => Err(StorageDown),
        }
    }
}

/// The kind of photo these first bytes belong to, as a file ending.
fn photo_kind(start: &[u8]) -> Option<&'static str> {
    if start.starts_with(&[0xFF, 0xD8, 0xFF]) {
        Some("jpg")
    } else if start.starts_with(b"\x89PNG\r\n\x1a\n") {
        Some("png")
    } else if start.starts_with(b"RIFF") && start.get(8..12) == Some(b"WEBP") {
        Some("webp")
    } else {
        None
    }
}

/// The answer to a list request (XML). None if it is not one.
fn parse_page(xml: &str) -> Option<Page> {
    if !xml.contains("<ListBucketResult") {
        return None;
    }
    let files = xml
        .split("<Contents>")
        .skip(1)
        .map(|c| {
            Some(File {
                key: between(c, "Key")?.to_string(),
                modified: between(c, "LastModified")?.to_string(),
            })
        })
        .collect::<Option<Vec<_>>>()?;
    let more = between(xml, "IsTruncated")? == "true";
    Some(Page { files, more })
}

fn between<'a>(xml: &'a str, tag: &str) -> Option<&'a str> {
    let (_, rest) = xml.split_once(&format!("<{tag}>"))?;
    rest.split_once(&format!("</{tag}>")).map(|(v, _)| v)
}

/// Percent-encodes a value for a signed address (everything but letters, digits and `-._~`).
fn percent(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'.' | b'_' | b'~' => {
                char::from(b).to_string()
            }
            _ => format!("%{b:02X}"),
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn photos_are_known_by_their_first_bytes() {
        assert_eq!(photo_kind(&[0xFF, 0xD8, 0xFF, 0xE0, 0, 16]), Some("jpg"));
        assert_eq!(photo_kind(b"\x89PNG\r\n\x1a\n\0\0\0\x0dIHDR"), Some("png"));
        assert_eq!(photo_kind(b"RIFF\x24\0\0\0WEBPVP8 "), Some("webp"));
        for bad in [
            &b""[..],
            b"<html><script>",
            b"%PDF-1.7",
            b"RIFF\x24\0\0\0WAVEfmt ",
            b"\xFF\xD8",
        ] {
            assert_eq!(photo_kind(bad), None);
        }
    }

    #[test]
    fn a_page_of_files_is_read() {
        let xml = "<?xml version=\"1.0\"?><ListBucketResult xmlns=\"x\"><Name>b</Name>\
            <IsTruncated>true</IsTruncated>\
            <Contents><Key>listings/a/1.jpg</Key><LastModified>2026-12-20T10:00:00.000Z</LastModified></Contents>\
            <Contents><Key>listings/a/2.jpg</Key><LastModified>2026-12-23T10:00:00.000Z</LastModified></Contents>\
            </ListBucketResult>";
        let page = parse_page(xml).unwrap();
        assert!(page.more);
        assert_eq!(page.files.len(), 2);
        assert_eq!(page.files[1].key, "listings/a/2.jpg");
        assert!(parse_page("<Error><Code>AccessDenied</Code></Error>").is_none());
    }

    #[test]
    fn age_is_counted_from_the_stored_time() {
        let day = 86_400;
        let now = 1_709_210_096; // 2024-02-29 12:34:56
        let file = |modified: &str| File {
            key: String::new(),
            modified: modified.to_string(),
        };
        assert!(file("2024-02-27T12:34:55.999Z").older_than(now, 2 * day));
        assert!(!file("2024-02-27T12:34:56.001Z").older_than(now, 2 * day));
        assert!(!file("2024-02-29T12:00:00.000Z").older_than(now, 2 * day));
        // A time in a shape we do not know counts as new.
        assert!(!file("Tue, 27 Feb 2020").older_than(now, 2 * day));
        assert!(!file("").older_than(now, 2 * day));
    }

    #[test]
    fn names_are_encoded_for_the_address() {
        assert_eq!(percent("listings/a_s.jpg"), "listings%2Fa_s.jpg");
        assert_eq!(percent("a&b c"), "a%26b%20c");
    }
}
