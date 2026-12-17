# Feature: Refresh reminders and automatic expiry

**Status:** approved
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
