-- What a cooperative or farmer group tells us so the team can check it: private to the seller and
-- the admins, never read by a public page. One row per cooperative.
CREATE TABLE cooperative_details (
    profile_id           uuid PRIMARY KEY REFERENCES seller_profiles (profile_id) ON DELETE CASCADE,
    contact_role         text NOT NULL CHECK (contact_role IN ('president', 'secretary', 'manager', 'treasurer')),
    org_type             text NOT NULL CHECK (org_type IN ('scoops', 'coop_ca', 'gic', 'union')),
    registration_number  text NOT NULL CHECK (char_length(registration_number) BETWEEN 2 AND 40),
    year_registered      integer NOT NULL CHECK (year_registered BETWEEN 1900 AND 2100),
    members              integer NOT NULL CHECK (members BETWEEN 1 AND 100000),
    head_office          text NOT NULL CHECK (char_length(head_office) BETWEEN 3 AND 120),
    updated_at           timestamptz NOT NULL DEFAULT now()
);
