-- Admins have no row in `profiles` (they live in Keycloak only), so "handled by" is a plain id, as
-- in `audit_logs`.
ALTER TABLE reports DROP CONSTRAINT reports_handled_by_fkey;
