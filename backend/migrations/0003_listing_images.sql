-- Photos of a listing. The files live in the MinIO bucket "listing-photos";
-- object_key is the file's name inside it (listings/<listing id>/<random>.jpg).
CREATE TABLE listing_images (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id  uuid NOT NULL REFERENCES listings (id) ON DELETE CASCADE,
    object_key  text NOT NULL UNIQUE,
    position    integer NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX listing_images_listing_idx ON listing_images (listing_id, position);
