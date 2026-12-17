-- First migration: reference tables and user profiles.
-- The full model is in docs/architecture/architecture.md ("Data model"). Later tables come in later files.

CREATE TABLE regions (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        text NOT NULL UNIQUE,
    name_en     text NOT NULL,
    name_fr     text NOT NULL,
    active      boolean NOT NULL DEFAULT true,
    sort_order  integer NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE produce_categories (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        text NOT NULL UNIQUE,
    name_en     text NOT NULL,
    name_fr     text NOT NULL,
    active      boolean NOT NULL DEFAULT true,
    sort_order  integer NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

-- One row per person. id = the Keycloak user id (the token's "sub").
CREATE TABLE profiles (
    id              uuid PRIMARY KEY,
    role            text NOT NULL CHECK (role IN ('farmer', 'cooperative', 'buyer', 'admin')),
    full_name       text NOT NULL,
    phone           text NOT NULL UNIQUE,
    region_id       uuid REFERENCES regions (id),
    town            text,
    language        text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'fr')),
    account_status  text NOT NULL DEFAULT 'pending'
                    CHECK (account_status IN ('pending', 'active', 'rejected', 'suspended')),
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);
