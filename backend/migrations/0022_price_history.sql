-- Every price the team publishes, kept for the "Lowest" and trend columns of the Market prices page.
CREATE TABLE market_price_history (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id  uuid NOT NULL REFERENCES produce_categories (id) ON DELETE CASCADE,
    price        integer NOT NULL CHECK (price > 0),
    recorded_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX market_price_history_category_idx ON market_price_history (category_id, recorded_at);

-- The prices already published are the first points.
INSERT INTO market_price_history (category_id, price, recorded_at)
SELECT category_id, price, updated_at FROM market_prices;
