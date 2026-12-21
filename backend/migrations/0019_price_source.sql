-- Where a price came from (for example a market survey), shown with the price.
ALTER TABLE market_prices ADD COLUMN source text NOT NULL DEFAULT '';
