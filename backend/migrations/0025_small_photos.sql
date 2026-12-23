-- Does this photo have a small copy (<name>_s.<ext>) next to it in storage? Lists show that one.
ALTER TABLE listing_images ADD COLUMN has_small boolean NOT NULL DEFAULT false;
