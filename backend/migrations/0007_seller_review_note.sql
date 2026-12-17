-- The reason the AgriDirect team gave when it asked a seller for changes or rejected the account.
-- The seller sees it; buyers never do. NULL = no reason (new, or approved, or edited since).
ALTER TABLE seller_profiles ADD COLUMN review_note text CHECK (char_length(review_note) <= 300);
