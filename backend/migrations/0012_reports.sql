-- A buyer's report of a public listing. One per person per listing; the team handles all the open
-- reports of a listing together.
CREATE TABLE reports (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id  uuid NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
    listing_id   uuid NOT NULL REFERENCES listings (id) ON DELETE CASCADE,
    reason       text NOT NULL CHECK (reason IN ('unavailable', 'wrong_details', 'advance_payment', 'fake', 'other')),
    status       text NOT NULL DEFAULT 'open'
                 CHECK (status IN ('open', 'dismissed', 'listing_hidden', 'seller_suspended')),
    handled_by   uuid REFERENCES profiles (id) ON DELETE SET NULL,
    handled_at   timestamptz,
    created_at   timestamptz NOT NULL DEFAULT now(),
    UNIQUE (reporter_id, listing_id)
);
CREATE INDEX reports_listing_idx ON reports (listing_id, status);
CREATE INDEX reports_reporter_day_idx ON reports (reporter_id, created_at);
