# Feature: Install, offline shell and service worker (PWA)

**Status:** approved
**Date:** 2026-12-17

The architecture ("PWA, offline and weak networks") sets the goal. This note fixes what is built now and one change from it.

## Who needs it and why
- Buyers on weak networks: the app opens with no connection and shows the produce they saw last.
- Sellers: their account, drafts and "Waiting to be sent" list open with no connection, so the outbox is useful where it is needed.
- Everyone: "Add to home screen" gives an app icon and a full-screen app.

## What is shown
- An app icon (the AgriDirect leaf, white on dark green) in every size a phone asks for, including a rounded "maskable" one for Android and an Apple icon.
- The page is linked to the manifest, so browsers offer to install it.
- When a new version is ready, a small note "A new version is ready · Update" at the top. Tapping it reloads. Nothing updates under the person's feet.
- Offline: the existing offline banner stays. A page that was never opened and is not cached shows the app with its normal "could not load" notice and "Try again".

## What is stored on the phone
- **Cache (service worker):** the app files (precached, so the app opens offline); public listing and seller answers (the last copy is shown when the network fails); listing photos (up to 60). Never cached: anything signed in (`Authorization` header), sign-in pages, and every request that is not a plain GET.
- **Seller's own data:** the account (`/me`), the list of their listings and their free spaces are copied to the device's storage after each successful load and loaded again when the app opens, so the Sell screen works offline. They are removed on sign out. This is the same device that already holds the sign-in token.
- **Outbox:** unchanged (IndexedDB).

## Works offline? How?
Open the app with no network: the service worker answers with the cached app, then the saved data fills the screens. The sign-in session is kept if the network is down at start (a failed renewal for network reasons no longer signs the person out; only a refusal from Keycloak does).

## Decision: a small hand-written service worker, not Workbox
The architecture note names Workbox. The needed behaviour is four rules (precache, network first for public data, cache first for photos, never cache signed-in calls) in about 150 lines. Workbox would add a large build-time dependency tree to a public repository for the same result, and every dependency is a thing to keep patched. The worker is a plain file (`frontend/public/sw.js`); a short script after the web export (`scripts/inject-sw.mjs`) fills in the list of files and a version. If the rules grow, moving to Workbox is a contained change.

## Out of scope
Web Push (Phase 4), the Android build, background sync (the outbox sends when the app is open), a bundle size budget in CI.

## Open questions
None.
