# Feature: Branded sign-in and first steps for sellers

**Status:** approved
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

## Open questions
None.
