-- Every time a buyer taps Call or WhatsApp on a seller's produce, one row. The seller and the
-- admins read it; the buyer's phone is only ever shown to admins.
CREATE TABLE contact_requests (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id    uuid NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
    seller_id   uuid NOT NULL REFERENCES seller_profiles (profile_id) ON DELETE CASCADE,
    listing_id  uuid REFERENCES listings (id) ON DELETE SET NULL,
    channel     text NOT NULL CHECK (channel IN ('call', 'whatsapp')),
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX contact_requests_seller_idx ON contact_requests (seller_id, created_at DESC);
CREATE INDEX contact_requests_buyer_idx ON contact_requests (buyer_id, created_at DESC);
