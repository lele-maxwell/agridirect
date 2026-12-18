# Feature: Keep the device sign-in behind an HttpOnly cookie

**Status:** done
**Date:** 2026-12-18

Replaces the interim choice in `docs/features/phase-3-sign-in-and-contact.md` (the long-lived refresh token kept in the browser's storage). The target design is in `docs/architecture/architecture.md` (Auth, steps 3 and 4).

## Who needs it and why
A buyer signs in once per device and stays signed in for months. Today the key that makes that possible (a Keycloak refresh token) sits in the browser's local storage, where any script running on the page could read it. Moving it to the server, behind a cookie that scripts cannot read, means a bug or a bad script on the page cannot steal a long-lived sign-in. Sellers and admins use the same sign-in on the web, so they get the same protection.

## What changes for people
Nothing they can see. They still give their phone and one code, stay signed in on the device, and sign out from the account screen. A new device still asks for phone and code.

## How it works
1. The app sends the person to Keycloak and back, as now. Back at the app, it sends the one-time code (with its PKCE verifier) to the API instead of to Keycloak.
2. The API exchanges the code with Keycloak, keeps the **refresh token encrypted** in a new table `device_sessions`, and answers with the short-lived access token and the id token only. It also sets the cookie `agridirect_device`: a random value, **HttpOnly**, **SameSite=Lax**, **Secure** when the site is served over https, limited to `/api/v1/auth`, lasting 400 days.
3. When the access token runs out the app calls `POST /api/v1/auth/refresh`. The browser sends the cookie by itself; the API finds the session, renews the token with Keycloak, stores the new refresh token, and answers with a new access token.
4. Signing out calls `POST /api/v1/auth/logout`: the session is marked revoked, the token is revoked at Keycloak too, and the cookie is cleared. The app then also ends the Keycloak browser session, as now.

The app no longer stores or sees a refresh token. It keeps the id token and who is signed in (display only), as now, so it can open offline.

## What the API stores
Table `device_sessions`: id, a hash of the cookie value (the cookie itself is never stored), the Keycloak user id, the encrypted refresh token (AES-256-GCM with a key from the environment, `DEVICE_TOKEN_KEY`, a fresh random nonce each time), a short device label (the browser's name, cut to 80 characters), created, last used, revoked. Revoked sessions and sessions unused for 400 days are deleted by the hourly job.

## Rules
- The refresh token never leaves the server. No API answer contains it.
- If Keycloak refuses the token (the session ended or was signed out elsewhere), the API revokes the session, clears the cookie and answers 401. If Keycloak cannot be reached the API answers 503 and keeps the session, so a bad network never signs anyone out.
- Two tabs renewing at the same moment are made to take turns (the row is locked while renewing).
- `DEVICE_TOKEN_KEY` is 64 hex characters (`openssl rand -hex 32`). In production it is a deploy secret and the API refuses to start the sign-in routes without it. Development compose has a clearly marked dev-only default.
- In development the app and API are on different ports of `localhost` (same site, so the cookie is sent); the API then allows credentials for the exact origins in `CORS_ALLOW_ORIGINS`. In production they share one address and CORS stays off.
- Only the one-time code exchange and refresh go through the API. Keycloak still shows the phone and code pages.

## API
- `POST /api/v1/auth/session` body `{ code, code_verifier, redirect_uri }` -> `{ access_token, id_token, expires_in }` and the cookie. Bad body 400; Keycloak refuses the code 401.
- `POST /api/v1/auth/refresh` (cookie) -> `{ access_token, id_token, expires_in }`; no or unknown or revoked cookie 401; Keycloak down 503.
- `POST /api/v1/auth/logout` (cookie) -> 204, always (no cookie is fine).
- Migration `0011_device_sessions.sql`.

## Out of scope
A list of a person's devices and "sign out everywhere", an Android secure-storage version, and moving the Keycloak pages behind the API.

## Notes on what was built
- API: `POST /api/v1/auth/session`, `/auth/refresh`, `/auth/logout` (handler `device_auth`, service `device_sessions`, repository `device_sessions`, Keycloak calls in `keycloak.rs`, encryption in `sealing.rs`, migration `0011`). The hourly job also deletes old sessions.
- App: `auth/oidc.ts` sends the code and the renewal to the API with `credentials: 'include'`; `AuthProvider` stores only the id token and the user. An older stored session that still holds a refresh token is removed and the person signs in once more.
- Config: `DEVICE_TOKEN_KEY` (production requires it; development compose has a dev-only default) and `COOKIE_SECURE=true` (set in the production compose). The API allows credentials only for the exact origins in `CORS_ALLOW_ORIGINS`.
- The id token is still kept on the device, as before: it is needed to end the Keycloak browser session on log out and is not a way to renew a sign-in.

## Tested for real
In headless Chromium against the dev stack with a fake buyer: sign-in sets the cookie (HttpOnly, SameSite=Lax, path `/api/v1/auth`, 400 days) and the browser's storage holds no refresh token; the cookie is invisible to page scripts; a reload renews through the cookie; a renewal without the cookie is 401; the answer holds only `access_token`, `id_token`, `expires_in` and is `no-store`; the database holds an encrypted token (741 bytes, no readable token inside) and the browser name; with Keycloak stopped the device stays signed in and its session is kept (503, not 401), and it renews once Keycloak is back; log out removes the cookie and revokes the session, and the old cookie value is then 401 and is cleared. Unit tests cover the encryption (wrong key, changed value), the cookie shape and parsing, the form encoding and the app's refusal-versus-outage handling.
- **Not tried:** the buyer's Call-or-WhatsApp sign-in screen with the long-lived (offline) option, over https with `Secure`, two tabs renewing together, a very old session being cleaned up, Safari or Firefox cookie handling.

## Open questions
None.
