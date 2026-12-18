# Feature: Seller registration wizard

**Status:** approved
**Date:** 2026-12-18

From `docs/product/product-and-design.md` F1 ("Register and verify the phone"): a step-by-step flow with "Step X of Y". Today registration is one long form (`RegisterForm`) that opens only after the phone code. The owner asked for the prototype's wizard.

## Who needs it and why
A farmer on a small phone, often on 3G, finds one long form tiring and error-prone. One small question group per screen, a progress bar and "Back" at every step are simpler ("farmer screens are very simple": big buttons, few items per screen).

## What the seller sees
Press **Register my farm or cooperative** on Seller sign in. Each step has "Step X of Y" with a thin progress bar, a Back button and a big Next button; answers are kept if the page reloads.
1. **Who are you selling as?** Farmer, or Cooperative or farmer group (two big choices, as now).
2. **About you** (farmer) / **About your cooperative**: your name (the contact person for a cooperative), the name buyers will see, and the **phone number** ("we will send you a code; never shown on the site").
3. **Where you farm:** region and town or village.
4. **Cooperative only, Cooperative papers:** role of the contact person, type of organisation, registration number, year registered, number of members, head office address (the fields we already have).
5. **Verify your phone:** a summary of the answers and "Verify and create account". It opens the code page for the number typed in step 2. After the code the app comes back, sends the registration by itself ("Creating your account...") and goes on.
6. **Add a photo:** a round photo or the farm's logo (optional) and, for a cooperative, the photo of the registration certificate (optional now, needed for the check). Then **Done**.
After step 6: the three first-steps cards, then "Waiting for approval", as built in `docs/features/branded-sign-in.md`.

Y is 5 for a farmer and 6 for a cooperative. A person who signs in with a phone that has no account has already verified it: step 2 does not ask for the phone, and step 5 becomes **Check and send** ("Send for approval"), so Y is the same.

## What differs from the prototype, and why
- No "Create a password" step: sellers sign in with a code (AGENTS.md).
- The photo and certificate come after the phone check, not before it. A photo can only be sent by a signed-in person, and a file cannot survive the trip to the code page; asking after verification avoids keeping photos on the device.

## Rules
- Nothing is sent to the server before the phone is verified. The answers wait on this device (local storage, this browser only) and are removed once the registration is sent. The phone is the one in the token: the API ignores any number in the body.
- The server validates everything again (names 2 to 80 characters, region from the list, cooperative papers in range). The wizard only helps.
- If sending fails after the code, the answers stay and "Try again" sends them again.
- Existing waiting or rejected sellers still edit their answers in the single form (`RegisterForm`), not the wizard.

## API
Nothing new: `POST /api/v1/me/registration`, then the existing photo and certificate routes.

## Out of scope
A password, WhatsApp codes, saving drafts on the server, and changing the editing form.

## Open questions
None.
