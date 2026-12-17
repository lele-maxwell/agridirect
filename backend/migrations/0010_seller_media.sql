-- File names (not addresses) of a seller's profile photo (public bucket "seller-media") and of a
-- cooperative's registration certificate (private bucket "private"; only admins get a signed link).
ALTER TABLE seller_profiles ADD COLUMN photo_key text;
ALTER TABLE cooperative_details ADD COLUMN certificate_key text;
