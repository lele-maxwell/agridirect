# Feature: Listing actions (pause, resume, sold out, renew, delete)

**Status:** approved
**Date:** 2026-12-17

Follows "Manage a listing" and the status table in `docs/product/product-and-design.md`.

## Who needs it and why
A seller whose produce is gone, or who needs a break, must be able to hide a listing at once. A seller at the free limit needs to delete one to make space.

## What the seller does
On each listing in **My produce**, plain buttons for what is possible in its current state:

| Status | Buttons |
| --- | --- |
| Live | Renew for 30 days, Pause, Mark sold out, Delete |
| Paused | Resume, Mark sold out, Delete |
| Sold out | Renew, Delete |
| Expired | Renew, Delete |
| Draft, Waiting, Rejected | Delete (Edit and Send stay as today) |

- **Pause:** hidden from buyers, still uses a space. **Resume** shows it again.
- **Mark sold out:** hidden from buyers. **Renew** brings it back with a new "available until" (30 days from today, or the old date if it is later) and shows it as updated today. Renew is for a new harvest or to confirm the listing is still available.
- **Delete** asks first: "Delete 'title'? Buyers won't see it anymore and it frees one listing space. This can't be undone." Then it is gone, with its photos.
- After each action a short message ("Paused. Buyers no longer see it.").

## Rules
- Only the owner, only an approved seller. Other people's listings answer "not found".
- Wrong state (for example Pause on a draft) answers 409 `not_allowed_now`.
- Resume on a listing whose date has passed answers 409 `listing_expired`: renew it instead.
- None of these go back to review: the listing was already approved. (Changing the text of a live listing, which does need review again, is not part of this step.)
- Paused, sold and expired listings still use a space; deleting frees it.

## API
- `POST /api/v1/me/listings/{id}/action` with `{ "action": "pause" | "resume" | "sold" | "renew" }`, answers the listing.
- `DELETE /api/v1/me/listings/{id}`, answers 204.
- The user comes from the token. Contact requests already sent keep their log entry (the link to the listing is cleared).

## Out of scope
Automatic reminders and expiry (Phase 4 "Keep listings fresh"), "Needs confirmation" status, editing a live listing, removing photo files from storage on delete (the orphan-file cleanup job), working offline (these need the network; an offline tap shows the usual "no connection" notice).

## Open questions
None.
