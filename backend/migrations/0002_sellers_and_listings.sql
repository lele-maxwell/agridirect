-- Public seller pages, listings, and the real reference data (regions, produce categories).
-- Demo records are not here: see backend/seed/demo.sql (loaded only when SEED_DEMO_DATA=true).

INSERT INTO regions (slug, name_en, name_fr, sort_order) VALUES
    ('adamawa',    'Adamawa',    'Adamaoua',    1),
    ('centre',     'Centre',     'Centre',      2),
    ('east',       'East',       'Est',         3),
    ('far-north',  'Far North',  'Extrême-Nord', 4),
    ('littoral',   'Littoral',   'Littoral',    5),
    ('north',      'North',      'Nord',        6),
    ('north-west', 'North West', 'Nord-Ouest',  7),
    ('south',      'South',      'Sud',         8),
    ('south-west', 'South West', 'Sud-Ouest',   9),
    ('west',       'West',       'Ouest',      10)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO produce_categories (slug, name_en, name_fr, sort_order) VALUES
    ('cocoa',      'Cocoa',      'Cacao',     1),
    ('coffee',     'Coffee',     'Café',      2),
    ('grains',     'Grains',     'Céréales',  3),
    ('plantain',   'Plantain',   'Plantain',  4),
    ('vegetables', 'Vegetables', 'Légumes',   5),
    ('roots',      'Roots',      'Tubercules', 6),
    ('beans',      'Beans',      'Haricots',  7),
    ('rice',       'Rice',       'Riz',       8)
ON CONFLICT (slug) DO NOTHING;

-- What the public seller page shows. Only farmers and cooperatives have one.
CREATE TABLE seller_profiles (
    profile_id           uuid PRIMARY KEY REFERENCES profiles (id) ON DELETE CASCADE,
    display_name         text NOT NULL,
    bio_en               text NOT NULL DEFAULT '',
    bio_fr               text NOT NULL DEFAULT '',
    verified_at          timestamptz,            -- set by an admin; NULL = not public
    usual_reply_minutes  integer CHECK (usual_reply_minutes > 0),
    is_demo              boolean NOT NULL DEFAULT false,
    created_at           timestamptz NOT NULL DEFAULT now(),
    updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE listings (
    id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id          uuid NOT NULL REFERENCES seller_profiles (profile_id) ON DELETE CASCADE,
    category_id       uuid NOT NULL REFERENCES produce_categories (id),
    region_id         uuid NOT NULL REFERENCES regions (id),
    town              text NOT NULL,
    title_en          text NOT NULL,
    title_fr          text NOT NULL,
    description_en    text NOT NULL DEFAULT '',
    description_fr    text NOT NULL DEFAULT '',
    grade_en          text NOT NULL DEFAULT '',
    grade_fr          text NOT NULL DEFAULT '',
    pickup_en         text NOT NULL DEFAULT '',
    pickup_fr         text NOT NULL DEFAULT '',
    quantity          numeric(14,2) NOT NULL CHECK (quantity > 0),
    unit              text NOT NULL CHECK (unit IN ('kg', 'tonne', 'bag', 'crate', 'bunch')),
    min_order_qty     numeric(14,2) NOT NULL CHECK (min_order_qty > 0),
    bag_size_kg       numeric(8,2) CHECK (bag_size_kg > 0),  -- when a unit is "bag"
    price             numeric(14,2) CHECK (price >= 0),      -- NULL = "ask the seller"
    price_unit        text CHECK (price_unit IN ('kg', 'tonne', 'bag', 'crate', 'bunch')),
    currency          text NOT NULL DEFAULT 'XAF',
    available_until   date NOT NULL,
    status            text NOT NULL DEFAULT 'draft'
                      CHECK (status IN ('draft', 'pending_review', 'active', 'paused', 'sold', 'rejected', 'expired')),
    last_confirmed_at timestamptz NOT NULL DEFAULT now(),
    is_demo           boolean NOT NULL DEFAULT false,
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now(),
    CHECK ((price IS NULL) = (price_unit IS NULL))
);

CREATE INDEX listings_public_idx ON listings (status, available_until, updated_at DESC);
CREATE INDEX listings_owner_idx ON listings (owner_id);
