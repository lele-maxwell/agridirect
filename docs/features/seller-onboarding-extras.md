# Feature: Seller onboarding extras (changes, reasons, edit while waiting, welcome)

**Status:** approved
**Date:** 2026-12-17

Finishes the parts of "Wait for approval, then onboarding" (`docs/product/product-and-design.md`, F2 and A4) that step 3 left open and that need no outside service.

## Who needs it and why
- A new seller who made a typo, or whose details the team cannot accept as they are, needs to know **what to fix** and to fix it without starting over.
- An admin who is not sure needs a middle answer between Approve and Reject.
- A newly approved seller needs a short welcome, once.

## What people see
**Seller, while waiting.** "Your account is being checked". A button **Edit my details** opens the same form as registration with their answers filled in. Saving keeps them in the queue.

**Seller, when the team asked for changes.** The same screen, with a box: "The AgriDirect team asked for changes:" and the reason in the team's words, then Edit my details. Saving sends the account back to the queue and the reason disappears.

**Seller, rejected.** "Your account was not approved." with the reason, and **Edit my details and send again**.

**Admin.** On each waiting seller: **Approve**, **Ask for changes** and **Reject**. The last two open a box for the reason (3 to 300 characters, in the language the admin writes; the seller sees it as written). A seller who already has a reason shows it to the admin too.

**Seller, after approval.** Once, on first opening the Sell tab as an approved seller: three welcome cards with Next and Skip: List your produce in 2 minutes; Buyers call or WhatsApp you (your number stays hidden); Keep listings fresh (10 listings are free). Then the produce screen. Remembered on that device.

## Rules
- Edit is allowed only while the account is waiting or rejected. An approved or suspended seller cannot use it (409 `not_editable`).
- A reason is always required for Ask for changes and for Reject.
- Approve clears any reason.
- "Ask for changes" is not a new account status: the account stays `pending` and carries the reason (`seller_profiles.review_note`). Editing, or approving, clears it. This avoids changing the status list that the rest of the system relies on.
- The reason is shown only to the seller and the admins. The phone number is still never public.

## API
- `PUT /api/v1/me/registration`: same body as registration; edits the caller's own details; the account goes to `pending`, the reason is cleared. 404 if no registration, 409 `not_editable`.
- `POST /api/v1/admin/sellers/{id}/changes` with `{ "reason": "..." }`: only for a waiting seller. 409 `not_pending` otherwise.
- `POST /api/v1/admin/sellers/{id}/reject` now takes `{ "reason": "..." }`.
- `GET /api/v1/me` returns the shop name and `review_note` with the profile. The admin seller list returns `review_note` too.
- Migration `0007`: `seller_profiles.review_note`.

## Out of scope (still open on the roadmap)
- Cooperative papers (type, registration number, year, members), office address and certificate photo, and the profile photo or logo. They need their own fields and the photo upload for documents, and a private place to keep them (certificates are not for buyers). One step of their own.
- An SMS to the seller on approval, changes or rejection: needs the SMS provider (open decision). The reason is in the app.
- Admin second sign-in step (Phase 5).
- Showing the welcome on other devices (it is remembered per device).

## Open questions
None.
