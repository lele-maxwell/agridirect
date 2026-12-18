# Feature: Stale listings

**Status:** approved
**Date:** 2026-12-18

From `docs/product/product-and-design.md` A6 ("Stale listings: listings not confirmed for the reminder period, with Remind per listing"). Builds on `docs/features/refresh-and-expiry.md`: a live listing nobody confirmed for 14 days asks its seller "still available?", and hides by itself after 21 days.

## Who needs it and why
Buyers lose trust when a listing is gone but still shown. The team can nudge the sellers who have not answered, before the listing hides itself.

## What people see
- **Admin:** a new section **Stale listings** in the admin page, and the "not confirmed for 14 days" line of the Overview now opens it. One card per live listing not confirmed for 14 days or more, oldest first: title, seller, "Not confirmed for N days", and "Available until" date. A **Remind** button on each. After pressing it the card says "Reminded today" (or "Reminded N days ago") and the button waits a day before it can be used again.
- **Seller:** on a listing that has been reminded, the "Needs confirmation" row also reads "The AgriDirect team asked you to check this listing." It goes away when the seller answers (Yes, I still have it; Sold; Pause), because that is when the listing stops being stale.
- **No message leaves the app yet.** Remind is seen by the seller inside the app. When the SMS and WhatsApp providers are chosen, the same button will also send a message. The Remind text says so to the admin: "Shown to the seller in the app."

## Rules
- Only a live listing (active, date not passed, seller active, not a demo) not confirmed for 14 days can be listed or reminded. The list is the same set the Overview counts.
- Remind: 404 when the listing is not in that set; 409 `reminded_recently` when it was reminded in the last 24 hours.
- Each Remind is written to the activity list as "Reminder sent" (`listing_remind`) with the listing's name.
- Sellers never see which admin reminded them.

## API
- `GET /api/v1/admin/stale-listings` (admins) -> `{ id, title, seller_id, seller_name, available_until, days_since_confirmed, reminded_days_ago }[]`, oldest first, at most 200. `reminded_days_ago` is null until reminded; a reminder older than the last confirmation does not count.
- `POST /api/v1/admin/listings/{id}/remind` (admins) -> 204.
- `GET /api/v1/me/listings` gains `team_reminded: boolean` on each listing.
- Migration `0014`: `listings.reminded_at`.

## Out of scope
SMS and WhatsApp reminders (need the providers), reminding all at once, changing the 14 and 21 day periods (they come with Platform rules), and a push notification.

## Open questions
None.
