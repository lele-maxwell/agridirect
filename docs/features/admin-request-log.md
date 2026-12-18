# Feature: Admin request log

**Status:** done
**Date:** 2026-12-18

From `docs/product/product-and-design.md` (every request is logged for the seller and admins) and the last open line of the admin tools. The API `GET /api/v1/admin/requests` already exists (Phase 3, step 5); this step gives admins a screen for it, like `docs/features/seller-request-log.md` did for sellers.

## Who needs it and why
When a seller says "a buyer never called me" or a buyer says "I contacted this seller", an admin needs to see who asked whom, about what and when. It also shows whether the app is bringing buyers to sellers.

## What the admin sees
- A new section **Requests** in the admin page. The Overview does not change.
- The list, newest first, up to 200: the buyer's name and phone number, "Called" or "Messaged on WhatsApp", the seller's name, the listing it was about (or "Shop page" when the buyer came from the shop page), and when ("Today", "2 days ago").
- Empty list: "No requests yet."
- A note at the top: "Every Call and WhatsApp tap by a buyer. Phone numbers are for the team only."

## Rules
- Admins only (the API checks the role from the token).
- The buyer's phone is shown here because admins already see buyer phones in Users and Reports; it is never shown to sellers or the public.
- Read-only: no delete, reply or block here. Blocking is in Users.

## API
Nothing new: `GET /api/v1/admin/requests`. A route test is added for the 401 and 403 answers.

## Out of scope
Search and filters, "mark as handled", per-listing counts, and paging past 200.

## Notes on what was built
- App: `features/admin/RequestsPanel.tsx`, `hooks/useAdminRequests.ts`, a **Buyer requests** section in the admin page. The API route was not changed except that the handler now checks the admin role before the database, with a route test (401, 403, 503 without a database).
- The list is fetched again each time the section opens.

## Tested for real
In headless Chromium as the admin with 9 logged requests, two added for the test (a Call about a listing and a WhatsApp from the shop page): the API list was newest first; the page showed buyer name and phone, "Called [seller]", "Messaged [seller] on WhatsApp", the listing title or "Shop page", the age, and the team-only note. No token gave 401; a seller on the admin route got 403, and the seller's own log still holds no phone. French labels showed. The two test rows were removed afterwards.
- **Not tried:** the empty state, 200 rows, and a very long buyer name.

## Open questions
None.
