# Feature: The app reads listings from the API

**Status:** done
**Date:** 2026-12-17

## Who needs it and why
Buyers. The produce shown on Home, Produce, the listing page and the seller page now comes from the database through the public API, not from records inside the app. When real sellers publish, their listings appear with no app change.

## What the user does (step by step)
Nothing new. The pages look the same.

## What is shown (screens, in English and French)
- While a list loads: "Loading…". If it cannot load (no network, server down): "We could not load this. Check your connection and try again." with a **Try again** button.
- A listing or seller that does not exist (or is not public) shows the existing "not found" page.
- The "Demo" label shows only on records marked demo.
- Words and formats are made in the app from the API's facts: "12 tonnes", "40 bags (60 kg)", "31 Jan 2027" / "31 janv. 2027", "2 days ago" / "il y a 2 jours".

## What is stored
Nothing new on the server. The app keeps fetched lists in memory for a minute (TanStack Query). The API sends both languages, so switching language makes no new request. Saving for offline use comes with the service worker.

## How the app finds the API
- `EXPO_PUBLIC_API_URL` empty (production): same address, paths like `/api/v1/listings` (the proxy sends `/api/*` to the API).
- Development: `compose.yaml` sets it to `http://localhost:3000` for both the built app (8080) and the hot-reload app (8081), and sets `CORS_ALLOW_ORIGINS` on the API to those two addresses. Production sets neither.

## Works offline? How?
Not yet beyond the one-minute memory. Offline caching is part of the PWA step.

## Out of scope
Photos, pagination beyond the first 100 listings, searching sellers that have no matching listing (the seller matches on the Produce page now come from the listings found), Call and WhatsApp.

## Open questions
None.
