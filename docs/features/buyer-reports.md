# Feature: Buyer reports

**Status:** done
**Date:** 2026-12-18

From `docs/product/product-and-design.md`: B6 "Report this listing" and A5 "Reports from buyers". The roadmap item also named the admin overview tiles, the stale listings list and the admin request log screen: those are separate steps.

## Who needs it and why
A buyer who finds a listing that is not real, not available, or asks for money in advance needs a way to tell the team. The team needs to see, per listing, how many people complained and why, and act.

## What people see
- **Buyer:** on a listing page, "Report this listing" opens a sheet with five reasons: Produce is not available; Quantity or details are wrong; Seller asked for payment in advance; Looks fake or suspicious; Something else. Pick one and press "Send report". A signed-out buyer first gives their name and confirms one code, exactly as before a Call (the report then carries on by itself). Afterwards: "Thank you. The AgriDirect team will look at it."
- **Seller:** nothing. They never see who reported.
- **Admin:** a new section **Reports** in the review screen. Tabs: Open and Handled. One card per listing with open reports: listing title, seller, number of reports, the reasons with how many each, and when the last one came. Three actions, which apply to all open reports of that listing:
  - **Hide listing:** the listing leaves the public pages and goes to "Not approved"; the seller may fix it and send it again for review.
  - **Dismiss:** the reports are closed, nothing else changes.
  - **Suspend seller:** needs a reason the seller reads (the same as in Users); all the seller's listings go off the public pages.
  A handled card shows its outcome as coloured text: Dismissed, Listing hidden or Seller suspended.

## Rules
- Only a verified phone can report (same as contacting a seller), so every report has a person behind it. An admin cannot report. A suspended buyer cannot.
- Only a listing that is public now can be reported, and not your own (400 `own_listing`; unknown or hidden listing 404).
- One report per person per listing (409 `already_reported`), and at most 10 reports per person per day (409 `too_many_reports`).
- Reasons are the five fixed codes: `unavailable`, `wrong_details`, `advance_payment`, `fake`, `other`. Anything else is 400 `invalid_reason`.
- Reports are written to the activity list: Hide and Dismiss as `report_hide` and `report_dismiss`; Suspend writes the usual `seller_suspend` with its reason.
- The reporter's name and phone are visible to admins only.

## API
- `POST /api/v1/reports` `{ listing_id, reason, buyer_name? }` -> 204. `buyer_name` is needed only when the person has no profile yet.
- `GET /api/v1/admin/reports?status=open|handled` -> one entry per listing and status: `listing_id`, `title`, `listing_status`, `seller_id`, `seller_name`, `seller_status`, `count`, `reasons` (newest first), `status`, `last_at`.
- `POST /api/v1/admin/reports/{listing_id}/hide`, `/dismiss`, `/suspend` (`{ reason }`) act on the open reports of that listing. 404 when none are open, 409 `not_allowed_now` when the seller cannot be suspended (a seller who is already suspended just has the reports closed).
- Table `reports` (migrations `0012` and `0013`): reporter, listing, reason, status (`open`, `dismissed`, `listing_hidden`, `seller_suspended`), handled by (a plain id, as admins have no profile row) and when.

## Out of scope
Reporting a seller shop (only listings for now), a free-text note with the report, telling the reporter the outcome, a Report button for signed-in sellers on other sellers' listings beyond what the same rules allow, an SMS to the seller, and the Overview tile "Open reports" (it comes with the Overview tiles).

## Notes on what was built
- API: `POST /api/v1/reports` and the admin routes (`handlers/reports.rs`, `services/reports.rs`, `repositories/reports.rs`, migrations `0012` and `0013`). Admin handlers check the role before anything else.
- App: `features/report/` (the sheet and the flow that carries on after the phone code), `features/admin/ReportsPanel.tsx` and `ReportCard.tsx`, texts in English and French. The sign-in trip is kept by `contact/pending.ts`, which now tells a contact from a report.
- A bug found by the browser test and fixed: "handled by" pointed at `profiles`, but admins have no profile row, so Hide and Dismiss failed with a database error. It is now a plain id, and a seller already suspended by a half-finished click just has the reports closed.

## Tested for real
In headless Chromium with fake people and test listings: a new buyer opens Report, sees the five reasons, cannot send before picking one and giving a name, confirms a phone, lands back on the listing with the sheet open, the reason and the name kept, and sends ("Thank you"); a returning buyer is not asked for a name. Same person twice 409, a bad reason 400, an unknown listing 404, no token 401, own listing 400, an admin 403, a seller on the admin routes 403. The admin card shows the title, seller, count, reasons, reporters and no phone numbers. Dismiss keeps the listing public; Hide takes it off the public pages (404) and sets it to Not approved; Suspend needs a reason, takes the seller's listings off the public pages and locks the seller out. Handled cards show the outcome, there are no action buttons on them, and an action on a listing with nothing open is 404. The activity list shows the three entries; the French Reports screen shows Classé, Annonce masquée, Vendeur suspendu and "Signalé par".
- **Not tried:** the daily limit of ten reports, the English Handled tab by clicking (checked in French and in the database), a report after the phone code on a real phone, and a report from a seller account that has a shop.

## Open questions
None.
