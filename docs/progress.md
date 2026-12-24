# Progress

Follows the phased plan in [architecture.md](architecture/architecture.md#phased-build-plan). Tick an item when it is merged.

## Phase 1 – Setup

- [x] Public monorepo: `frontend/`, `backend/`, `backend/keycloak/`, `deploy/`, `docs/`
- [x] Docs copied in: spec, product and design, architecture
- [x] Rust API starter (`/health`, `/ready`, first migration)
- [x] Expo app starter, exported as a PWA
- [x] Keycloak 26 image with the phone-OTP extension and the realm file
- [x] Docker Compose for development (`compose.yaml`) and production (`deploy/compose.prod.yml`) with memory limits
- [x] CI: lint, format, tests and builds for API, app and Keycloak extension; Docker builds; security checks
- [x] CD: images to ghcr.io on every merge to `main`, SSH deploy to the VPS
- [ ] Rent the VPS (4 or 8 GB), point the domain, add the deploy secrets, first deploy
- [x] Nightly backup container, with an automatic restore test (`docs/features/backups.md`)
- [ ] Backups for real: storage at another company, warning emails, first copy from the server

## Phase 2 – Public marketplace

- [x] Theme and components from the prototype, EN/FR
- [x] Home, produce search and filters, listing detail, seller page (demo data in the app; Call, WhatsApp and My list are placeholders until Phase 3)
- [x] Seed demo data (database tables, `SEED_DEMO_DATA`, public read-only listings API; the app reads from it)
- [x] PWA manifest icons, service worker (small hand-written one instead of Workbox, see the note), offline shell

## Phase 3 – Sign-in, listings and buyer contact

- [x] OTP channel decided: SMS first (WhatsApp "coming soon"); SMS sender built for any HTTP provider
- [ ] Choose the SMS provider, set `SMS_*` and try a real phone
- [ ] WhatsApp code sender
- [x] OTP rate limits per phone and per IP
- [x] Seller registration, admin approval, ask for changes with a reason, edit while waiting, welcome cards
- [x] Cooperative papers, private certificate photo and profile photo (`docs/features/cooperative-details.md`)
- [ ] SMS to the seller on approval (needs the SMS provider)
- [x] Listings with photos (presigned MinIO uploads) and the offline outbox
- [x] Buyer one-time verification with offline token; WhatsApp and Call with request logging
- [x] Keep the device sign-in token behind an HttpOnly cookie (`device_sessions`) instead of on the device (`docs/features/device-session-cookie.md`)
- [x] Free listing limit (10 by default, per-seller override; buying more space comes with bundles)

## Phase 4 – Retention and money

- [x] Listing actions: pause, resume, mark sold out, renew, delete (frees a space)
- [x] Refresh reminders in the app (Needs confirmation, Still available) and automatic expiry (hourly job)
- [ ] Reminders by SMS and WhatsApp (need the providers) and Web Push
- [x] Admin users table, suspend seller and block buyer with a reason, activity log
- [x] Buyer reports: Report button on listings, admin Reports section with Hide, Dismiss, Suspend (`docs/features/buyer-reports.md`)
- [x] Admin Overview: six tiles and a needs-your-attention list (`docs/features/admin-overview.md`)
- [x] Stale listings list with a Remind button (`docs/features/stale-listings.md`)
- [x] Admin request log screen (`docs/features/admin-request-log.md`)
- [x] Admin screens like the prototype: own header with counts, Overview band, two-column Review and Reports, Users table, More (`docs/features/seller-web-design.md`)
- [x] Admin Categories and regions: show or hide produce categories, add one, choose pilot regions; the app reads the public catalog (`docs/features/categories-and-regions.md`)
- [x] Market prices set by hand by the team: admin list and form, public Prices page with market, unit, date and change (`docs/features/market-prices.md`); price source stays an open decision
- [x] Post an update: the team writes a message for all sellers, shown in their Alerts for 30 days (`docs/features/post-an-update.md`); SMS and WhatsApp delivery wait for the SMS provider
- [x] Platform rules: the admin changes the free-listing limit and the reminder days (`docs/features/platform-rules.md`)
- [x] Seller screens like the prototype: seller navigation with avatar, wider pages, Manage listing, photos on new produce, edit a live listing (`docs/features/edit-live-listing.md`)
- [x] Views counter, contact taps per listing and the seller Alerts list (`docs/features/views-and-alerts.md`)
- [x] Seller greeting "Hello, [shop]" and the "Signed in as" note (`docs/features/seller-web-design.md`)
- [x] Lighter seller dashboard, My account page behind the avatar, My produce page with search and filters (`docs/features/seller-account-and-produce.md`)
- [x] Seller registration wizard: Step X of Y, phone check last, photo step after (`docs/features/register-wizard.md`)
- [x] Branded sign-in: AgriDirect-themed Keycloak pages, phone typed in the app, seller sign in like the prototype, first steps for sellers with no listing (`docs/features/branded-sign-in.md`)
- [x] Mobile Money provider chosen: Notch Pay (`docs/architecture/decisions/0005-notch-pay-for-mobile-money.md`)
- [x] Bundles with Mobile Money in the Notch Pay sandbox: buy, pay on the phone, bundle added, admin list (`docs/features/bundles-and-payments.md`)
- [x] Bundle packs with a discount: 5, 15, 30 and 60 listings, editable in Platform rules
- [x] Bundle alerts (active, ends soon, paused), pausing the newest listings when a bundle ends and bringing them back when a new one is paid
- [x] Several photos at once, photos no longer lost when new produce goes straight to review, and photos first in the Review queue (`docs/features/photos-and-review.md`)
- [x] Small photo copies for lists, only real photos accepted, daily clean-up of unused files, lighter home page (`docs/features/photo-storage.md`)
- [ ] Bundles still to do: live keys and one real small payment

## Phase 5 – Hardening and pilot

- [ ] Admin second factor (TOTP) in Keycloak
- [ ] Permission tests, restore of a real copy, 3G performance, bilingual QA, launch
