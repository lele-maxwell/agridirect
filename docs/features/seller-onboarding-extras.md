# Feature: Seller onboarding extras (changes, reasons, edit while waiting, welcome)

**Status:** done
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

## Notes on what was built
- API: `0007_seller_review_note.sql`; `PUT /api/v1/me/registration`; `POST /api/v1/admin/sellers/{id}/changes`; `/reject` now needs a reason (a body without one answers 400 `invalid_body` or `invalid_reason`). The reason is trimmed, 3 to 300 characters, no control characters. Editing is one transaction that locks the profile row, so an approval and an edit at the same moment cannot mix.
- App: `RegisterForm` also edits (prefilled, with Cancel); `AccountPanel` shows the reason and the Edit button; `features/admin/SellerRow.tsx` has the reason box; `features/sell/Welcome.tsx` is the three cards (remembered per device and per user in the device storage).
- **Tried for real** (headless Chromium, a new test seller and the admin in two separate sessions, real API): register, the admin asks for changes with a reason (Send is disabled until a reason is typed), the seller sees the reason and the form is filled in, saving removes the reason and the admin sees the new town; the admin rejects with a reason, the seller sees it and sends the account again; the admin approves, the seller sees the three welcome cards with Next, then Start selling, and the welcome does not come back after a reload. The API refused: an approved seller editing (409 `not_editable`), asking changes of an approved seller (409 `not_pending`), reject without a reason (400), a seller on the admin route (403). The public seller page shows no reason and no phone.
- **Not tried:** the French text on screen, a cooperative going through the same flow (same code, only the type differs), the welcome on a second device (it shows again there, by design).
- **Still open on the roadmap:** the cooperative papers, certificate photo and profile photo (their own step), and the SMS to the seller (needs the SMS provider).
