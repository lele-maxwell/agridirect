# Feature: Admin overview

**Status:** done
**Date:** 2026-12-18

From `docs/product/product-and-design.md` A2. The roadmap line also names the stale listings list and the admin request log screen: those are separate steps.

## Who needs it and why
An admin opens the admin page to see what needs doing today. One screen with a few numbers and what is waiting saves hunting through five sections.

## What the admin sees
The admin page opens on a new first section, **Overview**:
- **Six tiles:** Farmers, Cooperatives, Buyers, Live listings, To review, Open reports. Each is a number with its name, and pressing it opens the matching list: Farmers, Cooperatives and Buyers open Users with that filter; Live listings opens the listings list on Approved; To review opens the sellers list on Waiting (or the listings list on Waiting when no seller is waiting); Open reports opens Reports.
- **Needs your attention:** a short list of lines, shown only when the number is above zero, each opening its list: "N sellers waiting for approval", "N listings waiting for review", "N reported listings", and "N live listings nobody has confirmed for 14 days". The last one is a count only: the list of stale listings is its own step. When all numbers are zero the text says "All caught up".
- No greeting by name (admins have no name in the app).
- Colour: the numbers are dark text on neutral cards; "To review" and "Open reports" show their number in the warning colour when above zero.

## What the numbers mean
- Farmers, Cooperatives, Buyers: accounts that are active. Demo sellers are never counted. Suspended and waiting accounts are not counted.
- Live listings: listings buyers can see right now (active, date not passed, seller active), demo ones not counted.
- To review: sellers waiting for approval plus listings waiting for review.
- Open reports: listings that have at least one open report (the same cards as in Reports).
- Not confirmed for 14 days: live listings whose seller has not confirmed they are still available for 14 days (the reminder period).

## API
`GET /api/v1/admin/overview` (admins only; others 403) answers `{ farmers, cooperatives, buyers, live_listings, sellers_to_review, listings_to_review, open_reports, stale_listings }`, all whole numbers.

## Out of scope
A greeting by name, charts or trends, the stale listings list with a Remind button, the request log screen, bundle revenue, and automatic refreshing while the page stays open.

## Notes on what was built
- API: `GET /api/v1/admin/overview` (`handlers/overview.rs`, `services/overview.rs`, `repositories/overview.rs`): one query of counts, demo sellers and listings left out. No migration.
- App: `features/admin/OverviewPanel.tsx`, the first section of the admin page. A tile or a line sets the section and a starting filter (`UsersPanel` and `ListingQueue` take an initial value). The numbers are fetched again each time the Overview opens, because a decision elsewhere changes them (found in the browser test: they were stale after an approval).

## Tested for real
In headless Chromium as the admin, against numbers worked out separately in SQL (1 farmer, 1 cooperative, 1 buyer, 3 live listings, 2 to review, 1 open report, 1 not confirmed for 14 days): the tiles, the API and the attention lines all matched, with 4 demo sellers left out and no phone numbers on the page. Each tile opened the right list with the right filter (Farmers, Cooperatives, Buyers, Approved listings, Waiting sellers, Reports); the "listings waiting" line opened Waiting listings; the stale line opened the stale list once that was built. After approving the waiting seller, Farmers went from 1 to 2 and To review from 2 to 1. The French labels showed. A non-admin is 403 and no token 401 (route test).
- **Not tried:** the warning colour of the numbers by eye, a very large number, and the page on a phone-sized screen.

## Open questions
None.
