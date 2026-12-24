# AgriDirect architecture and tech stack

> This file is the reference for the technical design. Change it here, in the repository, when a decision changes. Updates since the first version (2026-12-17):
>
> - The repository is **public** on GitHub (`lele-maxwell/agridirect`), with the layout `frontend/`, `backend/` (with `backend/keycloak/`), `deploy/`, `docs/`, `scripts/`.
> - MinIO: official images are no longer published, so we run the community fork `pgsty/minio`, pinned ([decision 0002](decisions/0002-minio-image.md)).
> - Server size is still open: 4 GB (default memory limits) or 8 GB ([deployment.md](deployment.md)).

Dec 17, 2026

## Summary and recommended stack

AgriDirect is built as a Rust API (Axum) on PostgreSQL, with Keycloak for sign-in, MinIO for S3-compatible file storage, and one React Native + Expo app that ships now as an installable web PWA and later as a Play Store app. Everything runs in Docker on one rented server, so there are no per-service platform fees.

| Layer | Choice | Why |
| --- | --- | --- |
| App | React Native + Expo (Expo Router), TypeScript | One codebase: exported to web as the PWA today, built for Android (Play Store) later with no rewrite. |
| Styling | React Native `StyleSheet` + design tokens + a small in-house component set (see decision 0003) | Holds the prototype’s theme (dark green #14532D, Inter, pill buttons) on web and Android alike. |
| PWA and offline | Workbox service worker + TanStack Query cache + an outbox in IndexedDB | Expo does not generate a service worker; Workbox is the route Expo’s docs recommend. |
| i18n | i18next + expo-localization, EN and FR files | Translation keys everywhere, as the spec asks. |
| API | Rust, Axum, Tokio, SQLx | Fast and small on memory, so a cheap server goes a long way; SQLx checks SQL at compile time. |
| Database | PostgreSQL 17 | Relational model from the spec; one instance holds the app schema and Keycloak’s schema. |
| Auth | Keycloak 26 with a phone-OTP extension | Standard OpenID Connect tokens, admin console, session revocation, offline tokens for buyers. Keycloak has no SMS sign-in built in, so we add one (see Auth). |
| Files | MinIO (S3 API), presigned uploads | S3-compatible, so the app code works unchanged if storage moves to another S3 service. |
| Notifications | Web Push now; Expo push (FCM) for the Android build; SMS/WhatsApp for OTP and key reminders | Push is free; paid messages only where they must arrive. |
| Payments | A Cameroon Mobile Money aggregator (MTN + Orange) via webhook | Provider still open. |
| Hosting | One cloud server (e.g. AWS EC2), all parts as Docker containers, Caddy for HTTPS | Fixed monthly price; see Deployment, hosting and cost. |
| Quality | cargo test, Vitest/Jest, Playwright on the web export, GitHub Actions | Spec asks for unit, integration, role and failure tests. |

Two parts of this stack need care, both covered below: the community Keycloak phone extension is behind current Keycloak releases, and MinIO’s free edition is now in maintenance mode.

## System architecture

The app talks to two services on the same server: Keycloak for sign-in and the Rust API for everything else. The API checks every Keycloak token itself, and only the API holds the database and MinIO keys.

```mermaid
---
title: One server runs the API, Keycloak, database and files
---
flowchart TB
  subgraph device["Phone or computer: installed PWA"]
    app["App (Expo web)<br/>EN / FR · Android build later"]
    sw["Service worker<br/>cached app shell · recent listings"]
    outbox["Offline outbox<br/>IndexedDB queue · sends when online"]
  end
  subgraph vps["One 4 GB server, Docker Compose"]
    caddy["Caddy<br/>HTTPS certificates · serves PWA files"]
    api["Rust API (Axum)<br/>validation, roles · jobs, webhooks"]
    kc["Keycloak 26<br/>phone OTP sign-in · tokens, sessions"]
    pg[("PostgreSQL<br/>app + Keycloak DBs · full-text search")]
    minio[("MinIO (S3)<br/>listing photos · seller logos")]
    backup["Backup job<br/>nightly dump · copied off-site"]
  end
  contact(["WhatsApp or Call<br/>buyer talks to seller"])
  msg["SMS, WhatsApp, Push<br/>OTP, reminders, alerts"]
  momo["Mobile Money<br/>MTN + Orange, webhook"]
  offsite["Off-site backup<br/>another provider"]
  device -- "HTTPS: API calls and sign-in" --> caddy
  caddy --> api
  caddy --> kc
  api --> pg
  kc --> pg
  api --> minio
  device --> contact
  api --> msg
  kc --> msg
  api <--> momo
  backup --> offsite
```

- **Public pages** (home, produce, listing detail, seller page) are rendered statically by Expo Router where possible and fetch listings from public API routes that Caddy can cache, so a buyer on 3G sees content quickly.
- **Writes** (new listing, send request, review) go to the Rust API, which validates input, reads the user and role from the Keycloak token (never from the request body) and enforces ownership in SQL. The database account the API uses cannot change Keycloak’s tables.
- **Photos** upload straight from the phone to MinIO with a short-lived presigned URL, after the app shrinks them, so large files never pass through the API.
- **Contact** happens outside the app: the API logs the request, then the app opens WhatsApp with a prefilled message or the phone dialer.
- **Scheduled work** (listing refresh reminders, expiry, bundle end, photo cleanup) runs inside the Rust API as Tokio tasks, with a Postgres lock so a second API instance never runs the same job twice.
- **Ports**: only Caddy (443) faces the internet. Keycloak’s admin console is reachable only through a VPN or SSH tunnel.

## Data model

The model keeps the spec’s entities and adds what the prototype introduced: buyer requests by WhatsApp/Call, listing quotas and bundles, push subscriptions and reports. All keys are UUIDs, money is `numeric(14,2)` with a currency code beside it (XAF first), and every table has `created_at` and `updated_at`.

| Table | Key fields | Notes |
| --- | --- | --- |
| `profiles` | id (= Keycloak user id, the token’s sub), role, full\_name, phone, region\_id, town, language, account\_status | One row per person. Role: farmer, cooperative, buyer, admin. Status: pending, active, rejected, suspended. A `roles` array can replace `role` later for multi-role accounts. |
| `seller_profiles` | profile\_id, display\_name, organisation\_name, bio, photo\_path, logo\_path, verified\_at, listing\_limit\_override | Only farmers and cooperatives. Public seller page reads from here, never from `profiles`. |
| `regions`, `produce_categories` | name\_en, name\_fr, slug, active, sort\_order | Admin-managed reference data. |
| `listings` | owner\_id, category\_id, title, description, quantity, unit, min\_order\_qty, price, currency, region\_id, town, available\_until, status, last\_confirmed\_at, expires\_at, reviewed\_by, review\_note | Status: draft, pending\_review, active, paused, sold, rejected, expired. Full-text search column over title and description in EN and FR. |
| `listing_images` | listing\_id, storage\_path, width, height, sort\_order | Max 4 per listing (proposal). |
| `contact_requests` | buyer\_id, seller\_id, channel (whatsapp, call), message, status, created\_at | One row each time a buyer taps Call or Send request to a seller. Seen by that seller and admins. |
| `contact_request_items` | request\_id, listing\_id, quantity, unit | The listings in the buyer’s “My list” for that seller. Empty for a plain Call. |
| `listing_quotas` | seller\_id, free\_limit, bundle\_slots, valid\_until | Derived view of how many active listings a seller may have now. |
| `bundles`, `bundle_purchases` | name, slots, duration\_days, price, currency / seller\_id, bundle\_id, status, starts\_at, ends\_at | Admin-defined bundles; a purchase becomes active only after a confirmed payment. |
| `payments` | purchase\_id, provider, provider\_ref, phone, amount, currency, status, raw\_webhook | Status: pending, succeeded, failed, expired. Webhook is idempotent on provider\_ref. |
| `notifications` | recipient\_id, type, title\_key, params, read\_at | In-app list; text built from i18n keys in the reader’s language. |
| `push_subscriptions` | profile\_id, endpoint, keys, user\_agent, last\_used\_at | One per device that allowed push. |
| `reports` | reporter\_id, target\_type, target\_id, reason, status | Buyer “Report” on listings and sellers; admin queue. |
| `audit_logs` | actor\_id, action, entity\_type, entity\_id, before, after | Every admin decision, block, status change and quota override. |
| `market_prices` | category\_id, market, unit, price, currency, source, collected\_at, verified | Empty until a price source is chosen; spec requires source and date on every value. |

The spec’s `enquiries_offers`, `offer_messages` and `orders` are left out of the first build because negotiation now happens on WhatsApp or by phone. The tables can be added later without changing the ones above (see Open decisions).

Two tables come from the Keycloak setup: `device_sessions` (profile\_id, encrypted offline token, device label, created\_at, last\_used\_at, revoked\_at) for buyers and sellers on the web PWA, and no password or OTP table at all, because Keycloak stores credentials in its own schema.

## API

The Rust API is REST over JSON under `/api/v1`, versioned so an installed PWA that has not updated yet keeps working. Sign-in itself goes to Keycloak’s standard OpenID Connect endpoints; every API handler checks the Keycloak access token against Keycloak’s public keys, takes the user and role from it, validates input with serde + validator, and returns errors as `{ error: { code, message_key } }` so the app can show them in EN or FR. An OpenAPI file is generated from the Rust code (utoipa) and the app’s TypeScript client is generated from it.

| Method and path | Who | Purpose |
| --- | --- | --- |
| `GET /listings` | Public | Search and filter active listings; cursor pagination, small page size for 3G. |
| `GET /listings/:id`, `GET /sellers/:id` | Public | Listing detail and public seller page. |
| `POST /auth/otp/start`, `POST /auth/otp/verify` | Public | Handled by Keycloak’s phone-OTP flow, not the API; rate-limited per phone and per IP. |
| `POST /buyers/identify` | Public | First-time buyer: after Keycloak sign-in, saves the buyer’s name to their profile. |
| `GET /me`, `PATCH /me` | Signed in | Own profile and language. |
| `POST /listings`, `PATCH /listings/:id` | Farmer, cooperative | Create, edit, pause, mark sold, confirm still available. Quota checked on submit. |
| `POST /listings/:id/images` | Owner | Returns a MinIO presigned upload URL; the app uploads, then confirms. |
| `POST /contact-requests` | Buyer | Logs a Call or WhatsApp request (with items); returns the `wa.me` or `tel:` link. Idempotency key so an offline retry is not double-logged. |
| `GET /me/contact-requests` | Buyer, seller | Own sent or received requests. |
| `GET /bundles`, `POST /bundles/:id/purchase` | Seller | List bundles; start a Mobile Money payment. |
| `POST /webhooks/payments/:provider` | Provider | Signed webhook; confirms payment and activates the bundle. |
| `POST /push/subscribe` | Signed in | Save a Web Push subscription (or an Expo push token on Android later). |
| `POST /reports` | Buyer | Report a listing or seller. |
| `GET /admin/overview`, `/admin/review-queue`, `/admin/users`, `/admin/reports` | Admin | Dashboard and queues. |
| `PATCH /admin/listings/:id/review`, `PATCH /admin/users/:id/status` | Admin | Approve, reject, request changes, suspend, block buyer; each writes an audit row. |
| `/admin/categories`, `/admin/regions`, `/admin/bundles`, `/admin/rules` | Admin | Reference data, bundle prices, refresh period, free listing limit. |
| `POST /internal/cron/:job` | No public route | Not exposed: reminders, expiry and cleanup run as jobs inside the API (see System architecture). |

## Auth

Everyone signs in with a phone number and a one-time code through Keycloak; nobody has a password. Keycloak issues the tokens and holds the sessions; the Rust API checks the tokens and keeps everything else about the person in PostgreSQL.

**Phone OTP in Keycloak**

Keycloak has no SMS sign-in built in (a request to add it was [closed as not planned](https://github.com/keycloak/keycloak/issues/29436)), so it needs an extension:

- [keycloak-phone-provider](https://awesome.ecosyste.ms/projects/github.com%2Fcooperlyt%2Fkeycloak-phone-provider) (MIT) already does phone login, phone-only registration and auto-created users, but its latest release (2.3.3) targets Keycloak 21 and the code was last pushed in October 2024. Running Keycloak 21 would mean missing two years of security fixes.
- **Recommendation**: write a small AgriDirect authenticator for Keycloak 26 (Java, Keycloak’s extension API), using that project as a reference. It adds one “phone + code” step, finds or creates the user by phone, and sends the code through our own messaging service, so the OTP channel (SMS or WhatsApp) can change without touching Keycloak.

**Farmers and cooperatives**

1. Register with phone and code, then name, role, region and town. Keycloak creates the user; the API creates the profile with status pending.
2. An admin approves the account. Pending sellers can draft listings but nothing goes public.
3. The session stays on the device; sign-out is in Settings.

**Buyers: no password, one code per device (agreed 2026-12-17)**

1. A buyer browses with no sign-in.
2. On the first Call or Send request, a sheet asks for name and phone, then the code. Keycloak finds or creates a buyer user for that phone.
3. The app asks Keycloak for an **offline token** (the `offline_access` scope): a refresh token that outlives normal sessions and is renewed each time it is used. This is the device token.
4. On the web PWA the offline token never reaches the browser: the Rust API keeps it encrypted in a `device_sessions` table and gives the phone only a random id in a Secure, HttpOnly cookie. The later Android app keeps it in the phone’s secure storage instead.
5. On a new device the buyer enters only phone and code. Keycloak returns the same user, so the API restores their name and request history from PostgreSQL.
6. Blocking a buyer (admin Users page) sets the profile to suspended, disables the Keycloak user and revokes all their offline sessions, so every device is signed out. The API also checks the status on each request, so the block applies at once.

Proposal: offline sessions expire after 365 days without use; a buyer who comes back after a year confirms a code once more.

**Admins** are created only in Keycloak’s admin console, carry the realm role `admin`, and must use Keycloak’s built-in authenticator-app second factor. The admin console itself is not on the public internet.

**Abuse limits**: at most 3 codes per phone per 15 minutes and 10 per IP per hour (proposal), codes expire after 5 minutes, Keycloak brute-force detection on, and contact requests rate-limited per buyer in the API.

## File and image storage

Files live in MinIO through the standard S3 API, and photos are shrunk on the phone before upload, so a farmer on a weak network sends about 150 to 250 KB per photo instead of 3 to 5 MB.

- **On the phone**: expo-image-manipulator resizes to at most 1280 px on the long side and re-encodes as WebP or JPEG, which also drops location data. Uploads retry from the outbox if the connection drops.
- **Buckets**: `listing-photos` and `seller-media` (profile photos and logos) are public-read; writes only through presigned URLs that the API issues to the owner, valid for 10 minutes. Any future private files (ID documents for verification) go in a private bucket read only through the API.
- **Checks in the API**: allowed types JPEG, PNG, WebP; max 5 MB; random file names under the owner’s folder; files with no listing row are removed nightly.
- **Serving**: Caddy serves photos from MinIO with long cache headers; lists use a small copy (480 px) that the phone makes and sends with the full size (`docs/features/photo-storage.md`).
- **MinIO risk**: the free MinIO edition [entered maintenance mode](https://www.infoq.com/news/2025/12/minio-s3-api-alternatives) in late 2025: no new features, security fixes only case by case. Because the app only uses the S3 API, storage can move to Garage, SeaweedFS or a hosted S3 service with a config change. Recommendation: start on MinIO as chosen, pin the version, keep it off the public internet behind Caddy, and review before launch.
- **Search by photo (later)**: store an image embedding per listing photo (pgvector in the same PostgreSQL) so a buyer’s photo can be matched to similar listings or to a category.

## Notifications and reminders

In-app notifications and Web Push are free, so they carry most messages; SMS or WhatsApp is kept for the few that must reach a farmer whose app is closed.

| Event | Who | In app | Push | SMS / WhatsApp |
| --- | --- | --- | --- | --- |
| OTP code | Everyone | no | no | yes |
| Account approved or rejected | Seller | yes | yes | yes |
| Listing approved, rejected, changes requested | Seller | yes | yes | no |
| New buyer request | Seller | yes | yes | no (buyer already reaches them on WhatsApp or by phone) |
| Refresh reminder: “Is your maize still available?” | Seller | yes | yes | yes, if not confirmed after 2 days (proposal) |
| Listing expired | Seller | yes | yes | no |
| Bundle paid, bundle ending | Seller | yes | yes | no |
| New pending item in review queue | Admin | yes | yes | no |

**Refresh rule (proposal, admin can change)**: a listing asks for confirmation 14 days after it was last confirmed; the seller taps “Still available” or “Sold” in one step from the reminder. With no answer after 7 more days it becomes expired and leaves search.

The Rust API sends Web Push itself (VAPID keys, no paid service). It works on Android Chrome without installing; on iPhone it needs the PWA installed to the home screen (iOS 16.4 and later). The later Android build uses Expo push notifications through Firebase Cloud Messaging, so the API sends to whichever kind of subscription a device has. Messages are built from translation keys in the reader’s language, and reminders run as scheduled jobs inside the API.

## PWA, offline and weak networks, EN/FR

The Expo app is exported for the web (`expo export -p web`) and installed from the browser (“Add to home screen”); the same code is built for Android when a Play Store release makes sense. Expo does not make a PWA by itself, so the manifest and service worker are added by hand, as [Expo’s PWA guide](https://docs.expo.dev/guides/progressive-web-apps/) describes.

- **Install**: `manifest.json` with the AgriDirect name, icons and dark green theme, linked from Expo Router’s `+html.tsx`; an in-app Install prompt as in the prototype.
- **Service worker**: generated by Workbox after each web export. App files are precached; listing data uses network-first with a cached fallback; photos use cache-first with a size cap. A new version installs in the background and applies on next open with a small “Update ready” note, so an over-eager cache never traps people on an old version.
- **What works offline**: the app shell, the last listings and seller pages a person viewed (TanStack Query cache saved to IndexedDB), the seller’s own listings and drafts. Offline pages show the prototype’s offline banner and when the data was saved.
- **Outbox**: new or edited listings, photos, “Still available” taps and buyer requests are saved first, then sent when the network returns. Each item carries an idempotency key so a retry never creates a duplicate. The same outbox code works in the Android build with SQLite storage.
- **Contact offline**: Call works without data; WhatsApp opens when data returns. The request log entry is queued and sent later.
- **Bundle size risk**: React Native for Web ships more JavaScript than a plain web app. Budget: under 350 KB gzipped for the first public page (proposal), checked in CI, with static rendering and code splitting by route. Test on throttled 3G and a low-cost Android phone each release.
- **EN/FR**: i18next files, language in the URL (`/en`, `/fr`) for public pages so search engines index both, saved per user after sign-in. Dates, numbers and XAF amounts formatted by locale (1 400 FCFA in French).

## Listing limits and Mobile Money bundles

Each seller gets a free number of active listings; a paid bundle adds slots for a set time. The limit is checked on the server when a listing is submitted or reactivated, never only in the app.

1. Seller hits the limit and sees the bundle choices (admin sets slots, days and price in XAF).
2. Seller picks a bundle and confirms the Mobile Money number (MTN or Orange).
3. Server creates a pending payment and asks the aggregator to send a payment prompt to the phone.
4. Seller approves on the phone (USSD or app prompt), usually within 5 to 30 seconds.
5. The aggregator calls our signed webhook; we check the amount and reference, mark the payment succeeded and activate the bundle. Duplicate webhooks are ignored.
6. If nothing arrives in 10 minutes, the server asks the aggregator for the status before marking it expired, so a slow network never loses a paid bundle.

**Provider**: one aggregator that covers both MTN MoMo and Orange Money is simpler than two direct operator integrations. Candidates to compare: [Notch Pay](https://developer.notchpay.co/accept-payments/mobile-money) (documents MTN and Orange push payments with webhooks in XAF), Campay, CamooPay and pawaPay. Fees, settlement time and business paperwork decide it; none of these is chosen yet.

The spec lists Mobile Money as out of scope for the first prototype, so bundles come in phase 4, after the free limit is live. Until then admins can raise a seller’s limit by hand.

## Deployment, hosting and cost

Every part runs as a container on one 4 GB server: frontend, backend, Keycloak, MinIO and PostgreSQL, plus Caddy in front and a backup job, all started by one Docker Compose file. The chosen server is a Contabo Storage VPS 10 (2 vCPU, 4 GB RAM, 300 GB disk) at 5.76 EUR a month; the cost that grows with use is still the OTP messages.

| Container | Image | Role | Exposed |
| --- | --- | --- | --- |
| `caddy` | caddy:2 | HTTPS certificates (Let’s Encrypt), routes `/` to frontend, `/api` to backend, `/auth` to Keycloak, `/media` to MinIO | 80, 443 only |
| `frontend` | our image: Expo web export + service worker, served by a small static server | The PWA files | internal |
| `backend` | our image: Rust API, built in a multi-stage Dockerfile on a slim base | API, jobs, webhooks, Web Push | internal |
| `keycloak` | quay.io/keycloak/keycloak:26 + our phone-OTP extension, built in optimized mode | Sign-in, tokens, sessions | internal; admin console via SSH tunnel |
| `postgres` | postgres:17 | Databases `agridirect` and `keycloak`, separate users | internal |
| `minio` | MinIO, version pinned (see the MinIO risk under File and image storage) | Photo and logo buckets | internal |
| `backup` | own image: pg\_dump, the MinIO client and restic ([backup-and-restore.md](backup-and-restore.md)) | Nightly database dump and bucket copy to off-site storage, 30 days kept | internal |

Data sits on named Docker volumes; secrets come from an `.env` file on the server that is never committed. GitHub Actions builds and pushes the `frontend` and `backend` images to GitHub Container Registry, then the server pulls and restarts them. Staging runs as a second Compose project on the same server (or a small second instance) with its own databases and buckets.

| Item | Option | Cost | Notes |
| --- | --- | --- | --- |
| Server, chosen | Contabo Storage VPS 10: 2 vCPU, 4 GB RAM, 300 GB SSD, EU | [5.76 EUR/month](https://contabo.com/en/locations/europe) on a 24-month term | Cheapest plan found that meets 4 GB and 100 GB+. Shorter terms cost more per month. Contabo shares CPU more than premium hosts and support is slower, so off-site backups are a must. |
| Same size, more reliable | Hetzner CPX22: 2 vCPU, 4 GB RAM, 80 GB disk | [19.49 EUR/month](https://www.bitdoze.com/hetzner-cloud-cost-optimized-plans/) + 0.50 EUR IPv4 | Better network and support; needs a small extra volume to reach 100 GB. |
| Same size on AWS | Lightsail 4 GB: 2 vCPU, 80 GB SSD | [24 USD/month](https://aws.amazon.com/lightsail/pricing) | Fixed price with IP and 4 TB traffic. EC2 at this size costs more once disk and IP are added. |
| One step up | Contabo Storage VPS 20: 3 vCPU, 8 GB RAM, 400 GB SSD | [7.06 EUR/month](https://contabo.com/en/locations/europe) on a 24-month term | 1.30 EUR more for twice the memory; removes the tight fit described below. |
| Off-site backups | Any S3 storage at another provider | from about [3 USD/month](https://aws.amazon.com/lightsail/pricing) for 100 GB | Must not live only on the same server. |
| Domain | agridirect.cm or similar | about 10 to 40 USD/year (estimate) | .cm needs a local registrar. |
| OTP messages | SMS (e.g. [Twilio](https://www.twilio.com/en-us/sms/pricing/cm), 0.317 USD per SMS to Cameroon), a local gateway, or WhatsApp | 1,000 sign-ins by Twilio SMS is about 317 USD | Does not depend on the stack. Local gateway or WhatsApp quotes needed. |
| Mobile Money | Aggregator fee per bundle sale | a % per sale; to quote | Paid only when a seller buys a bundle. |

Fixed monthly cost on the chosen plan: about 9 to 10 EUR (server plus off-site backups), before OTP messages.

### Fitting everything in 4 GB

It fits for a pilot, but it is tight: Keycloak alone is sized by its makers at about [1,250 MB for 10,000 cached sessions](https://www.keycloak.org/high-availability/multi-cluster/concepts-memory-and-cpu-sizing), so here it runs smaller and keeps sessions in the database. Each container gets a hard memory limit in the Compose file so one service cannot starve the others.

| Container | Memory limit | Tuning |
| --- | --- | --- |
| `keycloak` | 1,100 MB | Heap capped at about 700 MB (`JAVA_OPTS_KC_HEAP`), optimized build, sessions stored in PostgreSQL, small caches, one realm. |
| `postgres` | 768 MB | `shared_buffers` 192 MB, `work_mem` 4 MB, `max_connections` 40, connection pool in the API. |
| `minio` | 512 MB | Single drive, `GOMEMLIMIT` about 400 MB, console off. |
| `backend` (Rust) | 256 MB | Usually well under 100 MB; DB pool of 10. |
| `caddy` | 128 MB | Also caches photos and API GET responses briefly. |
| `frontend` | 64 MB | Static files only. |
| `backup` | 256 MB | Works at night only, about 60 MB seen. |
| OS and Docker | about 350 MB | Plus a 2 GB swap file as a safety net. |

That is about 3.3 GB of limits, leaving around 600 MB for the disk cache. Rules that keep it working: build images in GitHub Actions, never on the server (compiling Rust needs more memory than the server has); restart Keycloak only in quiet hours because it peaks at startup; watch memory in monitoring and move to the 8 GB plan if swap is used for more than short spikes.

Self-hosting means we own server updates, monitoring (proposal: Uptime Kuma, which can run on the 8 GB plan or a free external checker on the 4 GB plan) and restore tests; plan a few hours a month. Prices checked 2026-12-17 from the linked pages.

## Phased build plan

The build follows the spec’s phases, reordered so a buyer can find produce and reach a farmer by the end of phase 3; each phase ends with something testable on a real phone.

1. **Setup**: GitHub repo (monorepo: `frontend/` Expo, `backend/` Rust, `backend/keycloak/` extension and realm export, `deploy/` Compose files), Docker Compose for local development, database migrations (SQLx), CI (Rust and TypeScript lint, type check, tests, image builds), staging on the VPS, README and environment list.
   - Done when: `docker compose up` starts all containers locally, and staging deploys from `main`.
2. **Public marketplace**: theme and components from the prototype, EN/FR, home, produce search and filters, listing detail, seller page, seeded demo data, PWA manifest, service worker and offline shell.
   - Done when: a visitor on a phone can install the app, browse demo listings in both languages and open them offline, within the bundle budget.
3. **Sign-in, listings and buyer contact**: Keycloak realm and the phone-OTP extension, seller registration and onboarding, create/edit/pause listings with photos and the outbox, admin review queue, buyer one-time verification with offline token, WhatsApp and Call with request logging, free listing limit.
   - Done when: a farmer publishes, an admin approves, a buyer contacts the farmer on WhatsApp, and the same buyer on a second device gets their name and history back after one code.
4. **Retention and money**: refresh reminders and expiry, Web Push, admin Users table with block buyer, reports, audit log views, bundles with Mobile Money.
   - Done when: a reminder reaches a seller, a test bundle payment activates extra slots, and a blocked buyer is signed out on every device.
5. **Hardening and pilot**: permission and ownership tests, rate limits, Keycloak and server hardening, backup restore test, accessibility and 3G performance checks, bilingual QA, privacy notice and terms, production deploy, admin and farmer guides.
   - Done when: the spec’s acceptance criteria pass and the test report is written.
6. **Later**: Android build for the Play Store from the same Expo code, market prices from a chosen source, search by photo, in-app offers and orders if pilots ask for them, cooperative member management.

## Open decisions

These need maxwell’s answer; the doc uses the recommendation until then.

| Decision | Options | Recommendation | Needed by |
| --- | --- | --- | --- |
| Repository | New private repo “Agridirect” on GitHub (spec’s name), or an existing one | New private monorepo, default branch `main` | Phase 1 |
| Keycloak phone OTP | Use keycloak-phone-provider on Keycloak 21, or write our own extension for Keycloak 26 | Own small extension on Keycloak 26 | Phase 3 |
| OTP channel | Twilio SMS, a local Cameroon SMS gateway, or WhatsApp authentication messages | WhatsApp first with SMS fallback, after comparing quotes | Phase 3 |
| Buyer offline session length | Never expires, or expires after a period without use | 365 days without use | Phase 3 |
| Mobile Money provider | Notch Pay, Campay, CamooPay, pawaPay, or direct MTN/Orange | One aggregator covering both operators; pick on fees and paperwork | Phase 4 |
| Server | 4 GB / 100 GB+ server: Contabo Storage VPS 10, Hetzner CPX22, or Lightsail 4 GB | Decided 2026-12-17: Contabo Storage VPS 10 (5.76 EUR/month); 8 GB plan if memory runs short | Phase 1 |
| File storage after MinIO | Stay on pinned MinIO, or move to Garage, SeaweedFS or hosted S3 | Start on MinIO; review before launch | Phase 5 |
| Login method vs spec | Spec says email/password; project decided phone OTP | Phone OTP only | Phase 3 |
| In-app offers and orders | Spec has offers, counter-offers and order records; prototype uses WhatsApp/Call only | WhatsApp/Call now; add offers and orders later if pilots ask | Phase 3 |
| Free listing limit and bundle prices | Number of free listings; bundle slots, days and XAF price | Admin-configurable; start with values maxwell sets | Phase 3 (limit), 4 (bundles) |
| Refresh period | Days before “still available?” and before expiry | 14 days, then 7 more before expiry | Phase 4 |
| Price source | Market price data for the Prices page | Keep placeholders until a source with date and market is found | Later |
| Domain | agridirect.cm, .com or other | Decide with branding | Phase 5 |

## Sources

- [AgriDirect requirements brief (spec)](../product/original-spec.md), v1.0, 10 December 2026
- [AgriDirect product and design documentation](../product/product-and-design.md) and the clickable prototype
- [keycloak-phone-provider project page](https://awesome.ecosyste.ms/projects/github.com%2Fcooperlyt%2Fkeycloak-phone-provider), [Keycloak issue 29436](https://github.com/keycloak/keycloak/issues/29436)
- [Expo PWA guide](https://docs.expo.dev/guides/progressive-web-apps/), [MinIO maintenance mode (InfoQ)](https://www.infoq.com/news/2025/12/minio-s3-api-alternatives)
- [Hetzner 2026 prices](https://www.bitdoze.com/hetzner-cloud-cost-optimized-plans/), [Contabo Europe prices](https://contabo.com/en/locations/europe), [Twilio SMS pricing for Cameroon](https://www.twilio.com/en-us/sms/pricing/cm), [WhatsApp Business Platform pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing), [Notch Pay Mobile Money](https://developer.notchpay.co/accept-payments/mobile-money)
