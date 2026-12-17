-- How many listings a seller may keep for free. NULL = the platform default (10, set in the API
-- until the admin "Platform rules" page exists). An admin sets this to give one seller more.
ALTER TABLE seller_profiles ADD COLUMN listing_limit_override integer
    CHECK (listing_limit_override BETWEEN 1 AND 500);
