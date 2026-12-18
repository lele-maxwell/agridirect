//! Encrypts a secret before it is stored (AES-256-GCM). The stored value is the random 12-byte
//! nonce followed by the encrypted bytes and their tag. Only someone with the key can read it,
//! and a changed byte is noticed.

use ring::{
    aead::{AES_256_GCM, Aad, LessSafeKey, NONCE_LEN, Nonce, UnboundKey},
    rand::{SecureRandom, SystemRandom},
};

pub struct Sealer(LessSafeKey);

impl Sealer {
    pub fn new(key: &[u8; 32]) -> Self {
        Self(LessSafeKey::new(
            UnboundKey::new(&AES_256_GCM, key).expect("32-byte key"),
        ))
    }

    pub fn seal(&self, plain: &[u8]) -> Vec<u8> {
        let mut nonce = [0u8; NONCE_LEN];
        SystemRandom::new().fill(&mut nonce).expect("random bytes");
        let mut data = plain.to_vec();
        self.0
            .seal_in_place_append_tag(Nonce::assume_unique_for_key(nonce), Aad::empty(), &mut data)
            .expect("encrypt");
        [nonce.to_vec(), data].concat()
    }

    /// None if the value was changed, or sealed with another key.
    pub fn open(&self, sealed: &[u8]) -> Option<Vec<u8>> {
        if sealed.len() < NONCE_LEN {
            return None;
        }
        let (nonce, rest) = sealed.split_at(NONCE_LEN);
        let nonce = Nonce::try_assume_unique_for_key(nonce).ok()?;
        let mut data = rest.to_vec();
        let plain = self.0.open_in_place(nonce, Aad::empty(), &mut data).ok()?;
        Some(plain.to_vec())
    }
}

/// 64 hex characters -> 32 bytes.
pub fn key_from_hex(s: &str) -> Option<[u8; 32]> {
    let s = s.trim();
    if s.len() != 64 || !s.is_ascii() {
        return None;
    }
    let mut out = [0u8; 32];
    for (i, b) in out.iter_mut().enumerate() {
        *b = u8::from_str_radix(&s[2 * i..2 * i + 2], 16).ok()?;
    }
    Some(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn what_is_sealed_can_be_opened_and_is_not_readable() {
        let s = Sealer::new(&[7u8; 32]);
        let sealed = s.seal(b"refresh-token-123");
        assert!(!sealed.windows(5).any(|w| w == b"token"));
        assert_eq!(s.open(&sealed).unwrap(), b"refresh-token-123");
        // A new nonce each time: the same text seals differently.
        assert_ne!(sealed, s.seal(b"refresh-token-123"));
    }

    #[test]
    fn a_changed_value_or_another_key_is_refused() {
        let s = Sealer::new(&[7u8; 32]);
        let mut sealed = s.seal(b"secret");
        assert!(Sealer::new(&[8u8; 32]).open(&sealed).is_none());
        *sealed.last_mut().unwrap() ^= 1;
        assert!(s.open(&sealed).is_none());
        assert!(s.open(&[1, 2, 3]).is_none());
    }

    #[test]
    fn keys_are_64_hex_characters() {
        assert_eq!(key_from_hex(&"ab".repeat(32)), Some([0xab; 32]));
        assert!(key_from_hex("abc").is_none());
        assert!(key_from_hex(&"zz".repeat(32)).is_none());
    }
}
