# Feature: Cooperative papers, certificate photo and profile photo

**Status:** approved
**Date:** 2026-12-17

From `docs/product/product-and-design.md` (F1 steps 2, 4 and 5): the cooperative's papers (text), the registration certificate photo, and an optional profile photo or logo. Built in two parts on the same day: the text details first, then the two photos.

## Who needs it and why
A cooperative or farmer group asks buyers to trust one shop that speaks for many members. The admin who approves it needs something real to check: the registration number against the official cooperative register, and a call to the contact person.

## What a cooperative gives
Besides the farmer's questions (contact person, cooperative name, region, town):
- **Contact person's role:** President, Secretary, Manager or Treasurer.
- **Type of organisation:** SCOOPS, COOP-CA, GIC, or Union or federation.
- **Registration number** (2 to 40 characters), **year registered** (1900 up to this year), **number of members** (1 to 100000).
- **Head office address** (3 to 120 characters).

A farmer sees none of this (apart from the optional profile photo).

**Photos** (sent after registering, from the "being checked" screen, because a photo needs an account to belong to):
- **Certificate photo** (cooperatives): a photo of the official registration certificate. **Private**.
- **Profile photo or logo** (everyone, optional): shown on the seller's public page in place of the initials.

## What people see
- **Seller:** the cooperative questions appear when "Cooperative or farmer group" is chosen. The same questions are filled in when they edit their details while waiting.
- **Admin:** on a waiting cooperative's card, the details, whether a certificate photo was sent, a **View certificate** button that opens the photo for a few minutes, and a short "Before you verify" list: check the registration number and name against the official register, that the certificate matches, and call the contact person. Opening the certificate is written to the activity log.
- **Buyers:** never see the papers or the certificate. They see only the profile photo, on the shop page.

## Rules
- Required for a cooperative, refused for a farmer (400 `invalid_cooperative`). Changing from cooperative to farmer while waiting removes the details.
- Stored in its own table, never in the tables the public pages read.
- Saved together with the registration or the edit, or not at all.
- The server checks every value, whatever the app checked.
- Two cooperatives with the same registration number are allowed for now; the admin decides when checking.

## How the certificate is kept private
- Listing photos and profile photos live in public-read buckets: anyone with the address can open them, which is fine for produce and a shop picture.
- The certificate goes in the **private** bucket, which no one can read without a signed address. The API gives that address only to an admin, valid for 5 minutes, one file at a time, and records who asked in the activity log. The seller can send a new one but cannot read it back (the app shows only "Certificate sent").
- Every upload is a signed form from the API for one file name, one image type and at most 5 MB, as for listing photos; the app shrinks the picture first, which also removes the phone's location data.
- The seller's file names are random and include their own id, and the API refuses a name that is not theirs.

## API
- `POST` and `PUT /api/v1/me/registration` take an optional `cooperative` object (`contact_role`, `org_type`, `registration_number`, `year_registered`, `members`, `head_office`).
- `GET /api/v1/me` returns the caller's own `cooperative` details in the profile; the admin seller list returns them for each cooperative.
- `POST /api/v1/me/photo/upload` and `POST /api/v1/me/photo` (record it), `DELETE /api/v1/me/photo`: the profile photo, any registered seller who is not suspended.
- `POST /api/v1/me/certificate/upload` and `POST /api/v1/me/certificate`: a cooperative that is waiting or was rejected.
- `GET /api/v1/admin/sellers/{id}/certificate`: admins only; answers `{ "url": "..." }`, valid 5 minutes.
- `GET /api/v1/me` also returns `photo_url` and `has_certificate`; the admin seller list returns `has_certificate`; the public seller answer returns `photo`.
- Migrations: `0009` (table `cooperative_details`) and `0010` (the photo and certificate file names).

## Out of scope
Checking the number against any outside register automatically, a rule that blocks duplicate numbers, "Verify and activate" as a separate button (approve does that), sending these photos with no network (they need a connection; an offline tap shows the usual notice), deleting old files from storage when a photo is replaced (the orphan-file cleanup job), and a rule that stops the admin approving a cooperative with no certificate (the card warns; the admin decides).

## Open questions
None.
