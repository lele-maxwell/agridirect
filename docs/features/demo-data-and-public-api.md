# Feature: Demo data and the public listings API

**Status:** approved
**Date:** 2026-12-17

## Who needs it and why
Buyers browsing before any real seller exists, and the team while building. The screens need real records to read; today the app carries them in the frontend. This moves them to the database and serves them through the public API, the same way real listings will be served later.

## What the user does (step by step)
Nothing new for a buyer. For a developer:
1. `./scripts/stack.sh up`. In development the API loads the demo data when `SEED_DEMO_DATA=true` (set in `compose.yaml`). Production leaves it off.
2. Open <http://localhost:3000/api/v1/listings>.

## What is shown (screens, in English and French)
No screen changes yet. The API returns every text in both languages (`{ "en": ..., "fr": ... }`), so one cached answer serves both. Dates are ISO dates; the app formats them.

## What is stored
- Migration `0002`: `seller_profiles` and `listings`, and the real reference rows for the 10 regions and 8 produce categories.
- Demo data (`backend/seed/demo.sql`): 4 sellers and 8 listings, all fictional, marked `is_demo = true`. Phone numbers are obvious fakes. Dates are relative to the day of seeding, so demo listings do not expire. Loading it twice changes nothing.
- No photos: listings have none until the upload flow (Phase 3).

## Public routes (`/api/v1`)
- `GET /listings`: filters `category`, `region`, `kind` (`farm` or `coop`), `q` (search), `sort` (`recent`, `qty`, `until`), `limit` (default 50, most 100).
- `GET /listings/{id}`, `GET /sellers/{id}`, `GET /sellers/{id}/listings`.
- Only listings that are `active`, not past "available until", and whose seller is active **and verified by an admin** are returned. Nothing else is ever public.
- No phone number or email is in any response.
- Errors: `{ "error": { "code", "message_key" } }`.

## Works offline? How?
The API answer is plain JSON that the app can cache (service worker, later).

## Out of scope
Switching the app from its built-in demo records to this API (next step, with CORS and a client hook). Cursor pagination. Writes, sign-in, photos, search ranking.

## Open questions
None.
