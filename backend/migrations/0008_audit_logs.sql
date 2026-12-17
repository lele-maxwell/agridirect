-- Who did what: every admin decision (approve, ask for changes, reject, suspend, reactivate, block,
-- unblock). The admin's id and phone are kept as they were; the name of the thing acted on is copied
-- so the entry still reads well after a listing or account is deleted. Admins read it; nobody else.
CREATE TABLE audit_logs (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id     uuid NOT NULL,
    actor_phone  text NOT NULL,
    action       text NOT NULL,
    entity_type  text NOT NULL CHECK (entity_type IN ('seller', 'buyer', 'listing')),
    entity_id    uuid NOT NULL,
    entity_name  text,
    detail       text CHECK (char_length(detail) <= 300),
    created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_logs_created_idx ON audit_logs (created_at DESC);
