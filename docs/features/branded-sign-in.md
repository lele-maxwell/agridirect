# Feature: Branded sign-in and first steps for sellers

**Status:** done
**Date:** 2026-12-18

Decision: `docs/architecture/decisions/0004-themed-keycloak-sign-in.md`. From the owner's review of the running app: the Keycloak page looks foreign, the seller sign-in should look like the prototype's Seller sign in, and new sellers should be shown the "List your produce in 2 minutes" steps.

## Who needs it and why
Farmers and buyers trust a product that looks like one thing from the first tap. A grey Keycloak page and a typed-twice phone number feel like a different site.

## What people see
1. **Seller sign in (Sell tab, signed out)**, laid out like the prototype: a round back button (to Home), the title "Seller sign in", "For farmers and cooperatives. Buyers don't need an account.", a **Phone number** field, a **Sign in** pill button, a **Register my farm or cooperative** outline button, and the note "New accounts are checked by the AgriDirect team before listings go live." There is no password and no "Forgot password?": sellers sign in with a code (AGENTS.md).
2. **Sign in** needs a phone number; it sends the code at once and opens the code step. **Register** uses the number if one is typed, otherwise Keycloak asks for it. Either way a phone with no profile goes on to the registration form after the code.
3. **The code step** is a Keycloak page in our look: AgriDirect logo, white card on grey-white, Inter, dark green pill buttons, "We sent a 6-digit code to [phone]", a code field, Confirm, "Send the code again", a language switch (EN/FR), and our own error texts. Keycloak's error and expired pages use the same look.
4. **First steps.** The three onboarding cards (List your produce in 2 minutes; Buyers call or WhatsApp you; Keep listings fresh) show:
   - right after a new seller sends the registration form (header "Thanks, we are checking your account"), and
   - when a seller signs in and has no listing yet (header "Account approved" when approved).
   Skip is always there. They show once per sign-in, not on every reload, and never to a seller who already has a listing, to buyers or to admins.
5. **Buyers:** the "Before you contact the seller" sheet asks for the name and the **phone number**; Send me a code goes straight to the code step.

## Staying signed in (no change)
The device cookie from `docs/features/device-session-cookie.md` keeps a returning device signed in: sellers and admins are asked for a code again only after logging out, 30 days without use, or 90 days after the last code; buyers after 365 days idle.

## Rules
- No colourful tiles; the theme uses the tokens in the Design guide.
- Never log or show a phone number in the URL beyond the `login_hint` on the sign-in redirect (it travels to our own Keycloak; it is not kept in links the app shares).
- The server still validates the phone; the app only helps with the format (+237 and 9 digits).

## Out of scope
A password, a custom in-app code screen, WhatsApp codes (still "coming soon"), changing the registration form, and an "email me" option.

## Notes on what was built
- Keycloak: `agridirect` login theme in the extension jar (`template.ftl`, `css/agridirect.css`, Inter 400 and 700 as 12 KB woff2 files, EN/FR switch), `loginTheme` in the realm file and set once on the existing dev realm with `kcadm`. The authenticator reads `login_hint`, sends the code at once, shows the code page again on a reload after a code went out, and has "Use another number". Pages that refuse (wait 30 seconds, send failed) keep the typed number.
- App: `auth/phone.ts` (+237 default, E.164 check), `login_hint` and `ui_locales` on the sign-in address, the new `SignInPanel`, a phone field on the Call, WhatsApp and Report sheets, and the first-steps rule (`AccountPanel`, `Welcome`, flag in the sign-in trip store, cleared at each sign-in).
- Found by testing: Keycloak ignored `kc_locale` on the first request, so French readers got English pages. The app now sends `ui_locales` as well.
- A reload of the Keycloak code page starts the sign-in again, so within 30 seconds it shows the phone page (number kept) with the wait message. The first code stays valid only in the first attempt.

## Tested for real
In headless Chromium on a phone-sized screen against the dev stack, with fake numbers: the seller sign-in layout (title, lead, phone field, Sign in, Register, note, round back button, no password field); a bad number refused in the app; a typed number went straight to the code page (no phone page), in Inter and the app colours; "Use another number" returned to the phone page with the number filled; the 30-second wait kept the number; a cooperative with no listing saw the three steps (Next, Next, Start) and then the account; a farmer with a listing saw none; Register with a new number reached the registration form, and sending it showed the steps with "Thanks. We are checking your account." and then the waiting screen; the buyer sheet asked for name and phone, kept Send disabled until both were valid, refused a bad number with a hint, and a valid one went straight to the code page and back to the listing with the contact done; the French sell screen and French code page showed. The test accounts were removed afterwards.
- **Not tried:** a real phone and real SMS, the page on a 3G line, the Report sheet with the new field by hand (same code as the Call sheet), a number in another country, Keycloak's error and expired pages by eye, and signing out and in again on the same tab to see the steps return.

## Open questions
- The prototype registers in steps ("Step X of 5"). We kept one form, with the phone check first. A step-by-step wizard would be its own task.
