# Feature: Edit a live listing (photos and small details)

**Status:** done
**Date:** 2026-12-18

## Who needs it and why

A seller whose listing is already live (or paused) needs to change it: new photos, less quantity left,
a later "available until" date. Until now only a draft or a rejected listing could be changed.
The review rule still holds: a change that could make buyers see a different product goes back to
the team first.

## What the user does (step by step)

1. Open the listing from the dashboard. The Manage listing page has an **Edit details** button.
2. The form opens with the photos and every field filled in.
3. **Small changes** stay live straight away: photos, quantity, minimum order, "available until".
4. **Big changes** (title, category, description, unit, price) send the listing back to
   "Under review". It is hidden from buyers until the team approves it. The form says so before saving.

## What is shown (screens, in English and French)

- Manage listing: an **Edit details** button for a live or paused listing.
- The edit form shows a plain note: "Changing the title, type, description or price sends this
  listing to the team to check again. Photos, quantity and date change straight away."
- After saving: "Saved" for a small change, "Sent to the team to check" for a big one.

## What is stored

Nothing new. A small change updates the listing row and `updated_at`. A big change also sets
`status = 'pending_review'`. Photos use the same table as before, now also for live and paused listings.

## Works offline? How?

No: editing a live listing needs the network (the same as renew, pause and delete). The form says so.

## Out of scope

- A "photos changed" flag for the team (a later item if misuse shows up).
- Editing a sold or expired listing: renew it first.
- Editing a listing that is already under review: wait for the answer.

## Open questions

None.

## Tested for real

In the browser and API with a test seller: a live listing shows Edit details; the form has photos, the
note and one Save button; a quantity and date change stays live; a price change moves it to "Under
review"; photos are refused once it is under review. Rust unit test for which fields count as big.
Description counts as a big change as well as title, type, unit and price. Not tried: a photo upload
on a live listing by hand, French text by eye.
