# 0004 – Sign-in looks like the app: a Keycloak theme plus a phone screen in the app

**Status:** accepted
**Date:** 2026-12-18

## Context
Sign-in runs on Keycloak pages that look like Keycloak (dark, generic). People should feel they never left AgriDirect. The options were to restyle those pages, or to build the whole sign-in inside the app and have the API talk to Keycloak.

## Decision
Keep Keycloak doing the sign-in and give it an AgriDirect **login theme** (logo, colours, Inter, pill buttons, English and French). The app asks for the phone number in its own screen and passes it to Keycloak as `login_hint`, so the one-time code is the only step that opens on a Keycloak page, and the person does not type the number twice.

## Why
- The code check, rate limits and tokens stay in the one place that is already built and tested. A custom sign-in path in our API would be new, security-sensitive code (abuse limits, token handling) and would change the device-cookie design.
- A theme gives the same look with little code. On the real domain the page sits on our own address (for example `auth.<domain>`).
- Passing the phone as `login_hint` removes the "type it again" step, which was the real annoyance.

## Consequences
- The login theme lives in the Keycloak extension jar (`backend/keycloak/phone-otp`) and is chosen as the realm's `loginTheme`.
- The phone step on the Keycloak page is skipped when a valid `login_hint` arrives; the page still exists for entries without a phone (for example "Register" with the field left empty).
- The look of two surfaces must be kept in step by hand (app tokens and the theme CSS).
- If we later want zero page changes, an in-app code screen can replace the last step; nothing here blocks that.
