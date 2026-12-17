-- A retry of "create this listing" must not create a second one. The app makes up a key for
-- each new listing and sends it every time it tries; the same key from the same seller is the
-- same listing.
ALTER TABLE listings ADD COLUMN client_key uuid;

CREATE UNIQUE INDEX listings_owner_client_key_idx ON listings (owner_id, client_key)
    WHERE client_key IS NOT NULL;
