# Feature: Seller dashboard, My account page and My produce page

**Status:** done
**Date:** 2026-12-21

## Who needs it and why

The seller's Sell page held everything: photo, buyer requests, every listing with its buttons, the
account details and Log out. It was crowded. The owner asked for a light dashboard, the account on its
own page behind the avatar, and a page for all produce with search and filters.

## What the user does (step by step)

1. **Dashboard** (`/sell`): "Hello, [shop]", the big Add produce button, how many free spaces are left,
   Buyer requests, Alerts (how many are new), and the top three products. "See all" opens My produce.
2. **My account** (`/sell/account`, the avatar in the header): profile photo or logo (change or remove),
   shop name, phone, account status, "Edit my details" while waiting or after changes were asked, the
   Open admin button for admins, and Log out.
3. **My produce** (`/sell/produce`, replaces Add in the navigation): every listing, a search box,
   filter chips (All, Live, Waiting, Draft, Paused, Ended) and Add produce at the top. Tap a listing to manage it.
4. Listing buttons (Renew, Pause, Mark sold out, Delete) sit in a tidy grid of equal buttons.

## What is shown (screens, in English and French)

- Navigation for a seller: Dashboard, My produce, Market, Alerts, with the avatar on the right.
- Top products are the three with the most contact taps, then views.
- An empty search says "No produce matches."

## What is stored

Nothing new.

## Works offline? How?

As before: the last loaded lists stay on screen; changes need the network.

## Out of scope

- Sorting options beyond the filter chips.

## Changing the shop name or town (decided 2026-12-21)

An approved seller can change the **shop name** and the **place** (region and town) from My account.
Because buyers rely on these, **a change sends the account back to the AgriDirect team to check**:

- The page says so before the seller types: "If you change the shop name or the town, the AgriDirect
  team must check your account again."
- Before sending, a confirmation says what happens: "Your produce is hidden from buyers until the team approves." with
  "Send to the team" and "Keep as it is".
- After sending, the account shows "Your account is being checked" and the live produce is hidden from
  buyers until approval. Nothing is deleted.
- Saving with nothing changed does nothing and does not ask for a review.
- The photo or logo can still be changed any time without a review.

Stored: nothing new. The profile status goes from approved to waiting, as for a new seller, and the
team's earlier note is cleared. API: `PUT /api/v1/me/shop` with shop name, region and town.

## Open questions

None.

## Tested for real

Browser, phone and web widths, as a test seller: the dashboard shows the greeting, Add produce, spaces
left, Buyer requests, Alerts and the top three; My produce shows every listing with search and filter
chips (a search for "beans" narrows the list, a nonsense search shows "No produce matches"); My account
shows the photo, details and Log out; the listing buttons sit in an even two-column grid. Not tried:
French text by eye, a waiting or rejected seller on the new pages.

## Shop change tested for real

Browser and API with a test seller: the warning shows before typing; saving without a change does
nothing; a change shows an inline "will be sent to the team" note and a confirmation (Keep as it is
leaves the account approved); sending makes the account waiting, the seller's 4 public listings
disappear from buyers, and the seller shows in the admin queue; the admin approved it and the name was
restored the same way; a one-letter name is refused. Not tried: French text by eye, a cooperative.
