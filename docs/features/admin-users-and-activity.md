# Feature: Admin users, suspend and block, activity log

**Status:** approved
**Date:** 2026-12-17

Part of "Admin users table, block buyer, reports, audit log" (Phase 4). This step builds the first three; buyer reports are a separate step (they need a "Report" button for buyers first).

## Who needs it and why
The AgriDirect team must see who is registered, stop a seller or buyer who abuses the platform, and be able to answer "who did what, and when" later.

## What the admin sees
The admin page (`/admin`, Review queue) gets two more sections next to New sellers and New listings:

**Users.** One list of everyone registered (farmers, cooperatives, buyers; admins are not listed). Chips: All, Farmers, Cooperatives, Buyers, Waiting, Suspended. Each row: name (and shop name), type, phone, town, joined date, status, and a number: listings for a seller, requests sent for a buyer. Search by name or phone.
- **Suspend seller** or **Block buyer**: opens a box for the reason (3 to 300 characters), then the account is suspended. **Reactivate** and **Unblock** put it back.
- A suspended seller disappears from buyers: their shop and all their listings are hidden. A blocked buyer cannot send Call or WhatsApp requests.

**Activity.** A list, newest first, of every admin decision: who (the admin's phone), what, on whom, the reason, and when. Seller approve, ask for changes, reject; listing approve, reject; suspend, reactivate, block, unblock.

## What the seller or buyer sees
- A suspended seller sees "Your account is suspended" with the reason on the Sell tab, and cannot add or manage produce.
- A blocked buyer sees "You can't send requests right now" in the contact sheet. The reason is kept for the team only.

## Rules
- Admins only, on every route (the role comes from the token).
- Only an active account can be suspended; only a suspended one can be reactivated. A waiting seller is handled in the review queue, not here. Admins cannot be suspended.
- Suspending or reactivating and its activity entry are saved together, so one never exists without the other.
- For the decisions that already existed (approve, ask for changes, reject), the entry is saved right after the decision. If saving the entry fails, the decision stands and the failure is written to the server log.
- Reasons are free text, as for the other decisions. Preset reason lists come with the admin tools polish.
- Phone numbers are shown to admins only; nothing here is public.

## API
- `GET /api/v1/admin/users?kind=all|farmer|cooperative|buyer|pending|suspended&q=text`, up to 200 rows.
- `POST /api/v1/admin/users/{id}/suspend` with `{ "reason": "..." }`; `POST /api/v1/admin/users/{id}/reactivate`. 404 for an unknown or admin id; 409 `not_allowed_now` from the wrong state.
- `GET /api/v1/admin/activity`, the latest 100 entries.
- Migration `0008`: table `audit_logs` (who, phone, action, kind and id of the thing, reason, time).

## Out of scope
- Buyer reports, Overview tiles, stale listings list, bundles and payments, categories and regions, Platform rules (other admin pages).
- SMS to the user, the "Verify and activate" cooperative checks (needs the papers), the seller's own request log screen.
- Seeing a user's request list in their record (the counts only for now).
- An audit entry for every kind of change (quota overrides are set in the database by hand today).

## Open questions
None.
