-- Bundles: extra listing spaces for a number of days, paid with Mobile Money (docs/features/bundles-and-payments.md).
ALTER TABLE platform_rules
    ADD COLUMN bundle_slots integer NOT NULL DEFAULT 5    CHECK (bundle_slots BETWEEN 1 AND 100),
    ADD COLUMN bundle_price integer NOT NULL DEFAULT 1000 CHECK (bundle_price BETWEEN 100 AND 1000000),
    ADD COLUMN bundle_days  integer NOT NULL DEFAULT 30   CHECK (bundle_days BETWEEN 1 AND 365);

CREATE TABLE bundle_purchases (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id     uuid NOT NULL REFERENCES seller_profiles (profile_id) ON DELETE CASCADE,
    reference     text NOT NULL UNIQUE,                       -- ours, sent to the provider
    provider      text NOT NULL DEFAULT 'notchpay',
    channel       text NOT NULL CHECK (channel IN ('cm.mtn', 'cm.orange')),
    amount        integer NOT NULL CHECK (amount > 0),        -- whole XAF, what the seller pays
    slots         integer NOT NULL CHECK (slots > 0),
    days          integer NOT NULL CHECK (days > 0),
    status        text NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'processing', 'paid', 'failed', 'expired')),
    provider_ref  text,                                       -- the provider's own reference: the only way to look a payment up
    phone_last3   text,                                       -- never the whole number
    created_at    timestamptz NOT NULL DEFAULT now(),
    checked_at    timestamptz,                                -- last time we asked the provider
    paid_at       timestamptz,
    starts_at     timestamptz,
    ends_at       timestamptz
);
CREATE INDEX bundle_purchases_seller_idx ON bundle_purchases (seller_id, created_at DESC);
-- One payment waiting at a time per seller: a second tap on Pay is refused.
CREATE UNIQUE INDEX bundle_purchases_one_open_idx ON bundle_purchases (seller_id)
    WHERE status IN ('pending', 'processing');

-- Every webhook is stored once: a repeat is answered and ignored. The body itself is not kept.
CREATE TABLE payment_events (
    event_id     text PRIMARY KEY,                            -- "<type>:<provider reference>"
    type         text NOT NULL,
    purchase_id  uuid REFERENCES bundle_purchases (id) ON DELETE SET NULL,
    received_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_entity_type_check;
ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_entity_type_check
    CHECK (entity_type IN ('seller', 'buyer', 'listing', 'category', 'region', 'price', 'update', 'rules', 'bundle'));
