# Feature: Cooperative details at registration (text only)

**Status:** approved
**Date:** 2026-12-17

Part of "Cooperative papers and certificate photo" from `docs/product/product-and-design.md` (F1 steps 2, 4 and 5). This step collects the **text** details. The certificate photo and the profile photo or logo are a later step: they need a private place to keep a document, which is a design of its own.

## Who needs it and why
A cooperative or farmer group asks buyers to trust one shop that speaks for many members. The admin who approves it needs something real to check: the registration number against the official cooperative register, and a call to the contact person.

## What a cooperative gives
Besides the farmer's questions (contact person, cooperative name, region, town):
- **Contact person's role:** President, Secretary, Manager or Treasurer.
- **Type of organisation:** SCOOPS, COOP-CA, GIC, or Union or federation.
- **Registration number** (2 to 40 characters), **year registered** (1900 up to this year), **number of members** (1 to 100000).
- **Head office address** (3 to 120 characters).

A farmer sees none of this.

## What people see
- **Seller:** the cooperative questions appear when "Cooperative or farmer group" is chosen. The same questions are filled in when they edit their details while waiting.
- **Admin:** on a waiting cooperative's card, the details and a short "Before you verify" list: check the registration number and name against the official register, and call the contact person. Admins see the details only there.
- **Buyers:** never. These details are private to the seller and the team.

## Rules
- Required for a cooperative, refused for a farmer (400 `invalid_cooperative`). Changing from cooperative to farmer while waiting removes the details.
- Stored in its own table, never in the tables the public pages read.
- Saved together with the registration or the edit, or not at all.
- The server checks every value, whatever the app checked.
- Two cooperatives with the same registration number are allowed for now; the admin decides when checking.

## API
- `POST` and `PUT /api/v1/me/registration` take an optional `cooperative` object (`contact_role`, `org_type`, `registration_number`, `year_registered`, `members`, `head_office`).
- `GET /api/v1/me` returns the caller's own `cooperative` details in the profile; the admin seller list returns them for each cooperative.
- Migration `0009`: table `cooperative_details`.

## Out of scope
The certificate photo, the profile photo or logo, checking the number against any outside register automatically, a rule that blocks duplicate numbers, "Verify and activate" as a separate button (approve does that).

## Open questions
None.
