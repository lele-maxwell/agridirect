# Feature: Sign-in, seller listings and buyer contact (Phase 3)

**Status:** approved (built in steps; each step is its own commit)
**Date:** 2026-12-17

The full design is in `docs/architecture/architecture.md` ("Auth", "Data model", "File and image storage"). This note fixes the order and what "done" means for each step.

## Who needs it and why
- Farmers and cooperatives, to put produce on the marketplace.
- The AgriDirect team, to check sellers before anything goes public.
- Buyers, to reach a seller by Call or WhatsApp, with the request logged.

## Steps (in order)
1. **The API knows who is calling.** *(done)* It checks the Keycloak token (signature, issuer, expiry) and reads the user and role from it, never from the request. `GET /api/v1/me` returns the person and their profile.
2. **The app signs people in.** OpenID Connect with PKCE against Keycloak: phone, then code. The app keeps the session, shows who is signed in, and signs out.
3. **Seller registration and admin approval.** A signed-in person registers as farmer or cooperative (name, region, town). Status starts as pending. An admin lists pending sellers and approves or rejects. Approval sets `verified_at` and the Keycloak role.
4. **Seller listings with photos.** Create, edit, pause, mark sold. Photos go from the phone to MinIO with a short-lived upload URL. New listings are reviewed by an admin before they are public. Drafts are saved on the device and sent when the network returns.
5. **Buyer contact.** First Call or WhatsApp asks for name, phone and code once; the device stays signed in (offline token kept by the API, cookie on the web). Every request is logged for the seller and admins.
6. **Abuse limits and the real code channel.** 3 codes per phone per 15 minutes and 10 per IP per hour; the SMS or WhatsApp sender once the channel is chosen.
7. **Free listing limit** per seller.

## What is shown (screens, in English and French)
Per step. Farmer screens stay very simple: big buttons, plain words, few items.

## What is stored
`profiles` already exists. Later steps add `contact_requests`, `listing_images`, `device_sessions`, an audit log and the listing limit (see the data model).

## Works offline? How?
Buyers keep browsing offline. Sellers' drafts and photos wait in an outbox (step 4).

## Out of scope
Payments and bundles, push notifications, reports and the admin second factor (Phase 4 and 5).

## Open questions
1. **Which channel sends the codes: SMS or WhatsApp?** Needed for step 6 only. Until then development shows codes in the Keycloak log.
