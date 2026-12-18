-- When the team last asked a seller to confirm a listing (shown to the seller in the app).
ALTER TABLE listings ADD COLUMN reminded_at timestamptz;
