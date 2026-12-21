-- The numbers the team can change: one row, never more.
CREATE TABLE platform_rules (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    singleton      boolean NOT NULL DEFAULT true UNIQUE CHECK (singleton),
    free_listings  integer NOT NULL DEFAULT 10 CHECK (free_listings BETWEEN 1 AND 100),
    reminder_days  integer NOT NULL DEFAULT 14 CHECK (reminder_days BETWEEN 3 AND 60),
    updated_at     timestamptz NOT NULL DEFAULT now()
);
INSERT INTO platform_rules DEFAULT VALUES;

ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_entity_type_check;
ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_entity_type_check
    CHECK (entity_type IN ('seller', 'buyer', 'listing', 'category', 'region', 'price', 'update', 'rules'));
