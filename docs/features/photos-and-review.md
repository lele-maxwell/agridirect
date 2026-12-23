# Feature: several photos at once, and photos first in Review

**Status:** done, checked in the browser
**Date:** 2026-12-23

## Who needs it and why

- **Sellers** had to open the photo chooser once per photo.
- **The team** decides from the photos, but the review card showed them small, under the text, with two
  very wide buttons. A listing with no photo gave no hint of it.
- **A fault found on the way:** photos chosen on new produce were lost when the seller sent it for review
  at once (the listing was sent first, and a listing in review takes no photos), or saved with no network.

## What the seller does

1. Taps "Add photos" and picks one or several, up to the room left (5 in total).
2. The app shrinks each one. If more were picked than there is room for, it keeps the first ones and says so.
   One photo that cannot be read does not lose the others.
3. "Send for review" now does, in this order: save the draft, send the photos, send for review.
4. If the server refuses a photo, the produce stays a draft and the seller is told to add it again.

## What the team sees

- The photo comes first and big: on top on a phone, on the left from 760 px. Small photos under it change
  the big one. Tapping the big one opens it full size, with next and previous.
- "No photo" in words when there is none.
- Quantity, minimum order, price with its unit, and the date as short label and value rows.
- Approve and Reject side by side, normal width. Seller cards get the same buttons.
- On a wide screen a card takes half the row, also when it is alone.

## What is stored

Nothing new. The unsent item on the device now holds the photos of new produce with it.

## Works offline? How?

Yes for sellers: the draft and its photos wait together in the outbox and go in the order above. Every
photo has an id made on the device, so a retry never adds it twice. Review needs the network.

## Out of scope

Small copies for lists, checking that an upload is really a photo, and removing unused files: built later the
same day, see `photo-storage.md`.

## All photos for buyers and sellers (2026-12-23)

- **Buyer listing page:** showed only the first photo. It now has the same gallery as Review: one big, small
  ones under it, tap for full size.
- **Manage listing (live or paused):** all the photos with Add and Remove, without opening Edit details.
  "No photo" in words when there is none.
- **"Demo listing"** shows only on demo data; the grade and "Pick-up / delivery" only when they are filled in.
