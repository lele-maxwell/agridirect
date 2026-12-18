-- A signed-in device. The browser holds only a random cookie value; we keep its hash here, with
-- the Keycloak refresh token encrypted (AES-256-GCM), so a script on the page can never read it.
CREATE TABLE device_sessions (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    cookie_hash    bytea NOT NULL UNIQUE,
    user_id        uuid NOT NULL,
    sealed_token   bytea NOT NULL,
    device_label   text NOT NULL DEFAULT '' CHECK (char_length(device_label) <= 80),
    created_at     timestamptz NOT NULL DEFAULT now(),
    last_used_at   timestamptz NOT NULL DEFAULT now(),
    revoked_at     timestamptz
);
CREATE INDEX device_sessions_user_idx ON device_sessions (user_id);
