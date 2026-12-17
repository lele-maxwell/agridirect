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
2. **The app signs people in.** *(done, web only)* OpenID Connect with PKCE against Keycloak: phone, then code. The app keeps the session, shows who is signed in, and signs out.
3. **Seller registration and admin approval.** *(done, basic)* A signed-in person registers as farmer or cooperative (name, region, town). Status starts as pending. An admin lists pending sellers and approves or rejects. Approval sets `verified_at` and the Keycloak role.
4. **Seller listings with photos.** *(done)* Create, edit, pause, mark sold. Photos go from the phone to MinIO with a short-lived upload URL. New listings are reviewed by an admin before they are public. Drafts are saved on the device and sent when the network returns.
5. **Buyer contact.** *(done; device token kept on the device for now)* First Call or WhatsApp asks for name, phone and code once; the device stays signed in (offline token kept by the API, cookie on the web). Every request is logged for the seller and admins.
6. **Abuse limits and the real code channel.** *(done; no SMS provider chosen yet)* 3 codes per phone per 15 minutes and 10 per IP per hour; the SMS or WhatsApp sender once the channel is chosen.
7. **Free listing limit** per seller. *(done)*

## What is shown (screens, in English and French)
Per step. Farmer screens stay very simple: big buttons, plain words, few items.

## What is stored
`profiles` already exists. Later steps add `contact_requests`, `listing_images`, `device_sessions`, an audit log and the listing limit (see the data model).

## Works offline? How?
Buyers keep browsing offline. Sellers' drafts and photos wait in an outbox (step 4).

## Out of scope
Payments and bundles, push notifications, reports and the admin second factor (Phase 4 and 5).

## Open questions
1. **Which channel sends the codes?** Decided: SMS first; WhatsApp is shown as "coming soon" (a later step, it needs a verified WhatsApp Business account and an approved message template). Still open: which SMS provider.

## Notes on step 2

- Sign-in runs in the web app (the installable PWA). The Sell tab shows "Seller sign in", sends the person to Keycloak for phone and code, and brings them back to "My account" with their phone and account status. Log out ends the Keycloak session too, so the next sign-in asks for a code again.
- The app keeps only the refresh token and id token on the device; the short-lived access token stays in memory and is renewed before it runs out.
- The development hot-reload app (port 8081) cannot sign in: Keycloak only allows the app's own address (`AGRIDIRECT_PUBLIC_URL`, port 8080 in development) as a return address, and production must not list a localhost address. Test sign-in on 8080.
- The API now answers the browser's preflight request for the origins in `CORS_ALLOW_ORIGINS`, which signed-in calls need.
- Native (non-web) apps stay signed out and show "Coming soon" for now.

## Notes on step 3

- **Who may do what.** The admin role is given by hand in Keycloak (a person with the `admin` realm role, for example `kcadm.sh add-roles -r agridirect --uusername <phone> --rolename admin`); it is never a sign-up choice. A seller's type (farmer or cooperative) and approval live in their profile row, keyed by the id in the checked token. An admin cannot register as a seller.
- **API.** `POST /api/v1/me/registration` (signed in; makes the profile and a not-yet-public shop, status `pending`; 409 if already registered). Admins only: `GET /api/v1/admin/sellers?status=pending|active|rejected|suspended`, `POST /api/v1/admin/sellers/{id}/approve` (status `active`, shop becomes public) and `/reject` (status `rejected`, shop hidden). The admin list shows the phone number to the team only; public routes never do.
- **App.** Sell tab: sign in, then the registration form (farmer or cooperative, names, region, town), then "Your account is being checked", then the account page. Admins see a "Review new sellers" button leading to the review queue at `/admin` (tabs Waiting, Approved, Rejected).
- **Not in this step** (still open for the roadmap item "Seller registration, onboarding, admin approval"): the cooperative papers and certificate photo (needs photo upload, step 4), the profile photo, the welcome slides after approval, "ask for changes" with a reason, a message to the seller when approved (needs the SMS channel, step 6), editing details while waiting, and the second sign-in step for admins.

## Notes on step 4 (first half: listings without photos)

- **API.** Approved sellers only (active profile): `GET/POST /api/v1/me/listings`, `PUT /api/v1/me/listings/{id}` (a draft or a rejected listing; it becomes a draft again), `POST /api/v1/me/listings/{id}/submit` (draft to waiting for review). Town and region come from the seller's profile. Admins: `GET /api/v1/admin/listings?status=pending_review|active|rejected`, `POST …/{id}/approve` (listing becomes public) and `/reject`. Prices are XAF per unit; no price shows "Ask the seller".
- **One text, two languages.** A seller types the name and details once; the API stores that text for both English and French. Translation is not part of this step.
- **App.** Sell tab: an approved seller sees a big "Add produce" button and their listings with a status in coloured text (Draft, Under review, Live, Changes needed…). The form has few boxes: name, category, how much, unit, smallest order, available for 14/30/60/90 days, optional price and details. Admins review listings in the same queue as sellers (section chooser).
- **Not done yet in this step:** a reason when rejecting, and pause, sold and renew (Phase 4 refresh rules). The free listing limit is step 7.

## Notes on step 4 (second half: photos)

- **How an upload goes.** The app shrinks the photo to at most 1280 px on the longer side and re-encodes it as JPEG (this also drops location data). It asks the API for a signed upload form (`POST /api/v1/me/listings/{id}/photos/upload`), sends the file straight to storage, then tells the API (`POST …/photos` with the file name). The API checks that the name belongs to that listing, that the file is in storage and at most 5 MB, and records it. `DELETE …/photos/{photo_id}` removes the row.
- **What the signed form allows.** One random file name, one content type (JPEG, PNG or WebP), 1 byte to 5 MB, for 10 minutes. Tried against real MinIO: a good photo, and refusals for an SVG, a 6 MB file, a changed content type, another listing's name and a file never uploaded.
- **Limits.** Up to 5 photos per listing, added only while the listing is a draft or has been rejected. Photos show on the listing page and cards once it is public, and to admins in the review queue.
- **Settings.** `S3_ENDPOINT` (inside Docker), `S3_PUBLIC_URL` (where browsers upload and read: `http://localhost:9000` in development, `https://<domain>/media` in production through Caddy), `S3_ACCESS_KEY`, `S3_SECRET_KEY`. Without them photos are off. In development MinIO allows the app's addresses with `MINIO_API_CORS_ALLOW_ORIGIN`. The API currently signs with the MinIO root keys; a key limited to the photo bucket would be safer before launch.
- **Not done:** a smaller card-size copy of each photo (full size is shown everywhere for now), removing files of deleted photos (rows are removed; a nightly clean-up is still to do), the seller photo and logo, native (non-web) uploads.

## Notes on step 4 (third part: the offline outbox)

- **What goes in it.** Saving a listing (new or changed, with or without "send for review") and adding a photo. If the send fails because of the network (no connection, timeout, server error 5xx, 408 or 429), the change is stored on the phone (IndexedDB, in memory if the browser refuses) and the seller goes back to the list. A refusal from the API (a 4xx such as bad data) is shown as an error and is not stored.
- **Why a retry is safe.** A new listing carries a `client_key` and a photo a `client_id`, both made up on the phone. The API returns the same listing or photo for the same key (`listings.client_key`, unique per seller, migration 0004; the photo's file name comes from its `client_id`). So a first try that did arrive but whose answer was lost does not create a copy.
- **How it is sent.** The seller's list screen sends the queue when the phone is online and signed in, oldest first, one run at a time. A network problem stops the run and keeps order (another try after 15 seconds); an item the API refuses is dropped so it cannot block the rest. The list shows "Waiting to be sent".
- **Tried for real:** a listing saved while every API call failed was stored (`agridirect-outbox` held it), then sent once the app loaded with the network back, and the queue was empty. The same create sent twice with one key gave one listing, and the same photo twice gave one photo.
- **Not done:** the Sell screen cannot open without a network yet (the account is not cached), so sending starts the next time it opens online; that comes with the offline shell in the PWA step. A queued photo was not tried through the real file chooser. Editing a listing offline needs its data cached, so only changes made while online-then-dropped are kept for now.

## Design of step 5 (buyer contact)

**What the buyer sees.** On a listing or seller page, Call and WhatsApp work like this:
1. Not signed in: a sheet "Before you contact the seller" asks for a name, then sends the buyer to Keycloak for phone and code (the same sign-in as sellers). They come back to the same page and the contact carries on.
2. Signed in: the sheet shows "Sending as [name]" and the contact. Call dials the seller; WhatsApp opens WhatsApp with a ready message (the listing, "Is it still available, and what is your price?").
3. The seller's number is never in a public answer. It is sent only in the answer to a logged contact request from a signed-in buyer.

**API.**
- `POST /api/v1/contact-requests` (signed in, not an admin) with `listing_id`, `channel` (`call` or `whatsapp`) and, the first time only, `buyer_name`. If the person has no profile yet, a buyer profile (role `buyer`, active) is made from the name and the token's phone. Refused: a listing that is not public, your own listing, a suspended buyer, more than 30 requests per hour from one buyer. It writes one row and answers with the seller's name and number.
- `GET /api/v1/me/requests` (sellers): who contacted me (buyer's first name and the channel, the listing, the time), newest first. No buyer phone.
- `GET /api/v1/admin/requests` (admins): the same with buyer name and phone.
- Stored in `contact_requests` (buyer, seller, listing, channel, time). The "My list" items table comes with that feature.

**Device sign-in (decision, interim).** The architecture note says the buyer's long-lived device token is kept by the API behind an HttpOnly cookie. For this step buyers use the same sign-in and session storage as sellers (a refresh token on the device, the access token in memory), asking Keycloak for an offline session so the device stays signed in without asking for a code again. The token is a little more exposed to a script on the page than the cookie design. Before launch the cookie design (`device_sessions`, token encrypted by the API) replaces it; it is tracked as a follow-up and does not change the API above.

**Not in step 5.** Rate limits on codes and the real code channel (step 6), blocking buyers and the Users page (Phase 4), "My list" sent by one WhatsApp message, seller stats from requests.

## Notes on step 5 (buyer contact, as built)

- **Tried for real.** A stranger opened a listing and tapped Call, typed a name and was sent to Keycloak, entered a new phone and a code, came back to the same listing with the sheet open and the name kept, and pressed Call now. That made a buyer profile (role `buyer`, active) and one logged request; the app then opened the call link. The device session Keycloak gave is an offline one (`typ: Offline`, 365 days), and a reload kept the buyer signed in. If the browser's Keycloak session is still alive from an earlier sign-in, Keycloak skips the code; that is Keycloak's normal behaviour.
- **API refusals tried:** your own listing, a draft listing, a wrong channel, no target, a made-up id (all refused), and no sign-in (401). A seller's page works as a target too (`seller_id`). The seller and admin log queries were run against real rows; the app has no screen for those logs yet (a later step with seller stats and the admin Users page).
- **App.** `features/contact/`: `ContactSheet` (name, code, "Sending as", Call now or Open WhatsApp), `useContactFlow` (opens the sheet again after the sign-in trip), link builders and the waiting-contact helper (with tests). The WhatsApp message is ready in the reader's language. Buyers on the Sell tab see a plain account card, not seller screens.
- **Contact is logged when the buyer presses the final button**, not when the sheet opens, and the seller's number only arrives in that answer.
- **Not done:** the HttpOnly-cookie device session (see the decision above, now on the roadmap), buyer sign-out from other devices, a logged request's follow-up status, "My list" by WhatsApp, native (non-web) contact, and a screen for sellers' and admins' request logs.

## Notes on step 6 (limits and SMS)

- **Limits** (in the Keycloak extension): 3 codes per phone in 15 minutes, 10 per address in an hour, 30 seconds between two codes to one phone, 5 tries per code, 5 minutes to use it. A refused ask is a plain message, not a lock-out. Tried for real: a first code, an immediate "send again" (asked to wait 30 seconds), two more after the wait, and a fourth refused ("Too many codes…"); exactly three codes had gone out.
- **Phone page:** "Send code by SMS", and a disabled "Send code by WhatsApp · Coming soon". The code page has "Send the code again". Both pages are in English and French.
- **SMS sender:** sends the text through any HTTP provider chosen by settings (see `backend/keycloak/README.md`), refuses a non-https address (except localhost), never logs the request, and shows "We could not send the code" if the provider refuses or cannot be reached. Tested against a local stand-in server (message, Authorization header, a refusal); **not tried with a real provider or a real phone yet.**
- **Not done:** the provider and a real-phone test, the WhatsApp sender, limits shared between several Keycloaks, and an approval or abuse alert to the team.

## Notes on step 7 (free listing limit)

- **The rule.** A seller keeps up to 10 listings for free (a constant in the API until the admin "Platform rules" page exists). Listings under review, live, paused, sold or expired use a space; drafts and rejected listings do not. An admin can give one seller a different limit (`seller_profiles.listing_limit_override`, set in the database for now; no screen yet).
- **Where it is enforced.** When a draft is sent for review. The seller row is locked while counting, so two sends at once cannot both take the last space. Over the limit the API answers 409 `listing_limit_reached` and the listing stays a draft. `GET /api/v1/me/quota` gives `limit`, `used`, `left`.
- **App.** The seller's list shows "You have N of M free listings left", or a warning when none are left; a send over the limit says the listing was saved as a draft only. English and French.
- **Tried for real:** with a limit of 2 and one space used, the first send went to review and the second was refused with `listing_limit_reached`; the quota moved from 1 left to 0.
- **Not done:** deleting a listing to free a space (Phase 4), buying more space with Mobile Money (bundles, later), the admin screen for the default and per-seller limits. A new listing sent in one go over the limit is saved as a draft, and pressing the button again makes another draft.
