-- How many times buyers opened a listing (a plain counter, no one is identified).
ALTER TABLE listings ADD COLUMN view_count integer NOT NULL DEFAULT 0;
-- When a seller last opened their Alerts page; newer alerts show as unseen.
ALTER TABLE profiles ADD COLUMN alerts_seen_at timestamptz;
