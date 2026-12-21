# Feature: Views counter and the Alerts list

**Status:** done
**Date:** 2026-12-21

## Who needs it and why

A seller wants to know if buyers look at their produce and when someone contacts them (the prototype's
Manage listing page and Alerts page). Both use data we already have, so no push messages are needed yet.

## What the user does (step by step)

1. **Views:** a buyer opens a listing page; the app tells the API once per device per listing per day.
   The seller sees the number on the Manage listing page, next to Contact taps and Last update.
2. **Alerts:** the seller opens Alerts (header, bottom tab or the bell). They see, newest first: who
   tapped Call or WhatsApp on which listing, listings that need changes, and listings that need
   "still available?". Opening the page marks them as seen; the tab shows a red count of unseen ones.

## What is shown (screens, in English and French)

- Manage listing: three boxes: Views, Contact taps, Last update. Contact taps now count by listing, not by title.
- Alerts: a list of lines with a plain sentence and the time ("Marie tapped WhatsApp on Fresh tomatoes").
  An empty list says "No alerts yet. When a buyer contacts you, you will see it here."
- Alerts for buyers and signed-out visitors keep the "coming soon" page.

## What is stored

- `listings.view_count` (a number; no person, device or address is stored).
- `profiles.alerts_seen_at` (when the seller last opened Alerts).
- Alerts are not stored: they are worked out from contact requests (last 30 days), rejected listings and
  listings not confirmed for 14 days.

## Works offline? How?

The last loaded list stays on screen (the app keeps API answers). Counting a view needs the network and is skipped offline.

## Out of scope

- Push, SMS and WhatsApp alerts (Web Push comes later).
- History of approvals ("your listing went live"): the data is not kept.
- Stopping people inflating Views: the count is a guide, not a promise. A seller opening their own listing counts.

## Open questions

None.

## Tested for real

Browser and API with test accounts: two opens of a listing the same day count one view; a WhatsApp tap
shows as one contact tap on that listing and as a line in Alerts; the Alerts tab shows a red count that
goes away after the page is opened; Manage listing shows Views and Contact taps. Not tried: French text by
eye, a phone-sized screen, the rejected and "still available?" lines by hand.
