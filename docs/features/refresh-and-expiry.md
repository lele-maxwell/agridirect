# Feature: Refresh reminders and automatic expiry

**Status:** done
**Date:** 2026-12-17

Follows "Keep listings fresh" (F6) in `docs/product/product-and-design.md` and the rule "listings carry an available-until date and sellers are asked to confirm availability after a set time".

## Who needs it and why
Buyers should not call about produce that is gone. Sellers should be asked, in one tap, whether they still have it, and a listing they forget must hide by itself.

## What happens
1. A live listing that has not been confirmed or updated for **14 days** shows **Needs confirmation** (brown text) to its seller. It stays visible to buyers.
2. On the seller's produce screen, a card for each such listing: "Do you still have your {title}?" with **Yes, I still have it** (the listing is "Updated today") and **No, it is sold** (Sold out, hidden).
3. After **21 days** without a confirmation, or once its "available until" date has passed, the listing **hides by itself** and becomes **Expired**. The seller can **Renew** it later (already built).
4. Renew, an approval and Yes, I still have it all count as a confirmation.

## Rules
- The "Needs confirmation" state is worked out from the date of the last confirmation; it is not a stored status, so it can never be out of date. Expired is a stored status, set by a background job.
- The job runs when the API starts and then every hour. A lock in the database means two API copies never run it at once.
- The two periods (14 and 21 days) are the platform defaults, set in the code until the admin "Platform rules" page exists. A seller choosing 7, 14 or 30 days in Settings is not part of this step.
- Only live listings are touched. Drafts, waiting, paused, sold and rejected listings are left alone. Expired listings still use a listing space (delete or renew them).
- A "Yes, I still have it" on a listing that is not live answers 409 `not_allowed_now`.

## API
- `GET /api/v1/me/listings` returns `needs_confirmation` (true or false) on each listing.
- `POST /api/v1/me/listings/{id}/action` accepts a new action `confirm` (live listings only).

## Out of scope
- SMS, WhatsApp and Web Push reminders: SMS needs the provider (open decision), WhatsApp is "coming soon", and Web Push is a separate piece (permission prompt, service worker handler, keys). The reminder is in the app for now.
- Seller-chosen reminder period, the admin Platform rules page, hiding paused listings, bundle end and photo-file cleanup (other jobs on the same scheduler, later).
- Showing "last updated" to buyers on the listing page beyond what exists.

## Open questions
None.

## Notes on what was built
- API: `repositories/expiry.rs` (the hide query, guarded by a database lock that lasts only for its transaction), `jobs.rs` (runs at start and every hour), the `needs_confirmation` flag in the seller's listings query, and the `confirm` action. The 14 and 21 day periods are `REMINDER_DAYS` and `HIDE_DAYS` in `repositories/my_listings.rs`. Demo listings are never expired. The Tokio `time` feature was added.
- App: a Needs confirmation line in warning colour and, under that listing, "Do you still have your {title}?" with Yes, I still have it, No, it is sold and Pause.
- **Tried for real** (four test listings, then browser): a listing 15 days old stayed live and asked to be confirmed; one 22 days old and one past its date were hidden by the job at API start (the log says 2 expired, the 8 demo listings were untouched) and a fresh one was left alone. The public list showed the first and the fresh one and hid the two expired. Yes, I still have it made the listing plain Live; Renew brought the 22-day one back; Confirm on an expired listing answered 409 `not_allowed_now`.
- **Not tried:** waiting for the hourly tick (only the run at start), two API copies at once (the lock is a standard database one), the French text on screen.
- **Still open:** SMS and WhatsApp reminders, Web Push, the seller's own reminder period, the admin Platform rules page.
