-- When a bundle ends, live listings above the seller's limit are paused (docs/features/bundles-and-payments.md).
-- They are marked, so a new bundle brings back these and never the ones the seller paused.
ALTER TABLE listings
    ADD COLUMN paused_for_space boolean NOT NULL DEFAULT false,
    ADD CONSTRAINT listings_paused_for_space_check CHECK (NOT paused_for_space OR status = 'paused');

-- Set once the end of a bundle has been dealt with.
ALTER TABLE bundle_purchases ADD COLUMN end_handled_at timestamptz;
CREATE INDEX bundle_purchases_ending_idx ON bundle_purchases (ends_at)
    WHERE status = 'paid' AND end_handled_at IS NULL;
