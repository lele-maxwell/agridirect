# Feature: Seller request log ("Buyer requests")

**Status:** done
**Date:** 2026-12-17

The API already logs every Call and WhatsApp tap and answers `GET /api/v1/me/requests` (step 5 of Phase 3). This step gives sellers a screen for it.

## Who needs it and why
A seller whose phone rings or whose WhatsApp pings wants to see, in one place, who asked about what and when, and to know that the app is bringing them buyers.

## What the seller sees
- On the Sell tab, under the "Add produce" button, a line **Buyer requests** with the number of requests in the last 7 days ("3 this week"), or "None yet". Tapping it opens the list.
- The list (**Buyer requests**), newest first, up to 100: the buyer's name, "Called you" or "Messaged you on WhatsApp", which listing it was about (or "Your shop page" when the buyer came from the shop page), and when ("Today", "2 days ago"). A back button returns to the Sell tab.
- Empty list: "No requests yet. When a buyer taps Call or WhatsApp on your produce, it shows here."
- A note at the top: "Buyers' phone numbers are not shown. Answer calls and WhatsApp messages as usual."

## Rules
- Only the signed-in seller's own requests (the API takes the seller from the token).
- No buyer phone number, ever. Names are what the buyer typed.
- Read-only: no reply, delete or block here. Blocking buyers is an admin tool.
- The list is kept on the device like the rest of the seller's data, so it opens offline with the last copy.

## API
Nothing new: `GET /api/v1/me/requests`.

## Out of scope
Per-listing contact counts, an admin request log screen, "mark as handled", notifications for a new request.

## Open questions
None.

## Notes on what was built
- App only; the API route already existed. New: `features/sell/RequestsScreen.tsx` (route `/sell/requests`), `requestTime.ts` (reads the times as the API writes them and counts the last 7 days; two unit tests), a `useMyRequests` hook, and an entry card on the Sell tab (`MyProduce`). The list is saved on the device like the other seller data, so it opens offline.
- **Tried for real** (headless Chromium, real API): a seller with 3 requests sees "Buyer requests, 3 this week" on the Sell tab; the list shows the buyer's name, "Called you" and "Your shop page" with "Today"; no phone number appears on the page or in the API answer; with the network cut and the page reloaded, the list still shows; Back returns to the Sell tab. A seller with none sees "None yet" and the empty text. French title, empty text and Sell tab entry were checked too.
- **Not tried:** a request about a single listing (the title shows in place of "Your shop page", same code), a WhatsApp line on screen, the list at 100 requests.
- **Testing note:** the per-phone code limit (3 in 15 minutes) also applies to repeated browser tests; restarting the dev Keycloak resets it.
- **Still open:** the admin request log screen, per-listing contact counts, a notification when a new request comes.
