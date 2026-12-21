-- Indicative market prices typed in by the team: one row per produce category.
CREATE TABLE market_prices (
    category_id     uuid PRIMARY KEY REFERENCES produce_categories (id) ON DELETE CASCADE,
    price           integer NOT NULL CHECK (price > 0),
    unit            text NOT NULL,
    market          text NOT NULL,
    previous_price  integer CHECK (previous_price > 0),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

-- The activity log also records the team's changes to categories, regions and prices.
ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_entity_type_check;
ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_entity_type_check
    CHECK (entity_type IN ('seller', 'buyer', 'listing', 'category', 'region', 'price'));
