-- Messages the team posts for all sellers; they show in each seller's Alerts.
CREATE TABLE team_updates (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title       text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 80),
    body        text NOT NULL CHECK (char_length(body) BETWEEN 3 AND 500),
    created_by  uuid REFERENCES profiles (id) ON DELETE SET NULL,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX team_updates_created_idx ON team_updates (created_at DESC);

ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_entity_type_check;
ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_entity_type_check
    CHECK (entity_type IN ('seller', 'buyer', 'listing', 'category', 'region', 'price', 'update'));
