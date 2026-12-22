-- Four packs instead of one bundle size: bigger packs cost less per listing (docs/features/bundles-and-payments.md).
CREATE TABLE bundle_packs (
    position  smallint PRIMARY KEY CHECK (position BETWEEN 1 AND 4),
    slots     integer NOT NULL CHECK (slots BETWEEN 1 AND 500),
    price     integer NOT NULL CHECK (price BETWEEN 100 AND 1000000)     -- whole XAF
);
INSERT INTO bundle_packs (position, slots, price) VALUES
    (1, 5, 1000), (2, 15, 2700), (3, 30, 4800), (4, 60, 8400);

-- Purchases keep their own listings, price and days, so nothing already bought changes.
ALTER TABLE platform_rules DROP COLUMN bundle_slots, DROP COLUMN bundle_price;
