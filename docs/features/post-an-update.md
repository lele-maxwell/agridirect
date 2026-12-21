# Feature: Post an update (admin)

**Status:** approved
**Date:** 2026-12-21

## Who needs it and why

The team needs a way to tell all sellers something (a market day change, a new rule, a reminder to refresh
produce) without calling each one. Contact by SMS or WhatsApp comes later with the SMS provider; for now
the update appears in each seller's Alerts.

## What the user does (step by step)

1. **Admin:** More > Post an update. Type a title and a message, press **Post update**. Below, the list of
   recent updates with date, each with **Remove**.
2. **Seller (farmer or cooperative):** the update shows as a line in Alerts, newest first, counted in the
   Alerts badge like any new alert, and kept for 30 days. Tapping nothing is needed.

## What is shown (screens, in English and French)

- Admin form: Title (up to 80 characters), Message (up to 500). Messages: "Update posted", "Update removed",
  "Write a title and a message".
- Seller Alerts: "Team update: {title}" with the message under it. The team writes the text; it is shown as
  written, so write it in English and French in the same message if both are needed.
- Buyers do not see updates (they have no Alerts yet).

## What is stored

New table `team_updates` (migration 0017): `id`, `title`, `body`, `created_by` (a plain id: admins have no profile row), `created_at` (migrations 0017 and 0018). Posting and removing
are written to the activity log. The API takes the admin from the token and checks the text on the server.

## Works offline? How?

Seller Alerts are cached like other lists. Posting needs the network.

## Out of scope

- Sending by SMS or WhatsApp, targeting some sellers only, scheduling, editing an update, French/English
  versions of the same update, updates for buyers.

## Open questions

None.
