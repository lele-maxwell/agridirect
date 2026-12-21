# Feature: Platform rules (admin)

**Status:** approved
**Date:** 2026-12-21

## Who needs it and why

Two numbers decide how the platform behaves, and until now they were fixed in the code: how many listings
a seller may have for free, and after how many days a listing asks "still available?". The team should be
able to change them without a release.

## What the user does (step by step)

1. The admin opens More > Platform rules. The row shows the free-listing limit ("10 free").
2. Two numbers can be changed: **Free listings per seller** (1 to 100) and **Ask "still available?" after**
   (3 to 60 days). Under each is one plain sentence saying what it does.
3. **Save rules** stores both. A message says "Rules saved". Out-of-range numbers are refused with a message.

## What is shown (screens, in English and French)

- The form with the two numbers and a note: "A listing hides by itself 7 days after the reminder if the
  seller does not confirm it." and "A seller with their own limit (set by the team) keeps it."
- Everything the seller and the admin see (the "free listings left" count, the Stale listings list, the
  Overview count, Alerts, "Needs confirmation") now uses the saved numbers.

## What is stored

New table `platform_rules` (migration 0020): one row with `free_listings` (default 10, 1 to 100) and
`reminder_days` (default 14, 3 to 60). The hiding time is always the reminder days plus 7 (it was 14 and 21),
so the order can never invert. Saving is written to the activity log. The API checks the range.

## Works offline? How?

Admin screens need the network. Sellers get the effect through the same API calls as before.

## Out of scope

- The contact-requests-per-hour limit (a safety setting, stays in the code).
- The 7-day gap between the reminder and hiding, listing "available until" limits, bundle prices.

## Open questions

None.
