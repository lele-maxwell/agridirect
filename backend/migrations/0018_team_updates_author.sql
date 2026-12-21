-- An admin has no profile row (only farmers, cooperatives and buyers do), so the author is kept as a
-- plain id; the activity log names who posted.
ALTER TABLE team_updates DROP CONSTRAINT team_updates_created_by_fkey;
