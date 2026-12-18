# backend/keycloak/ – sign-in

Keycloak 26 (`quay.io/keycloak/keycloak:26.8.3`) with our own phone + one-time code extension, built in optimized mode into the `agridirect-keycloak` image. Nobody has a password: farmers, cooperatives and buyers sign in with their phone number and a code.

| Path | What it is |
|---|---|
| `Dockerfile` | Builds the extension with Maven, then Keycloak with it (PostgreSQL, health checks, served under `/auth`). |
| `phone-otp/` | The extension (Java 21, Maven). Adds the "AgriDirect phone OTP" step: phone number, then a 6-digit code; finds or creates the user by phone. |
| `realm/agridirect-realm.json` | The `agridirect` realm, imported at start if it does not exist yet: roles `farmer`, `cooperative`, `buyer`, `admin`, the public `agridirect-frontend` client (PKCE; its `basic` scope puts the user id, `sub`, in tokens, which the API needs), the `agridirect-backend` client, the phone sign-in flow, brute-force protection, 365-day offline sessions for buyers. Values like `${AGRIDIRECT_PUBLIC_URL}` come from environment variables. |

Why our own extension: the community keycloak-phone-provider only supports Keycloak 21 (see `docs/architecture/architecture.md`, "Auth").

## The code channel

Codes are sent by an `OtpSender`, picked with `AGRIDIRECT_OTP_CHANNEL`:

- `log` (development only): writes the code to the Keycloak log. Refused unless `AGRIDIRECT_OTP_ALLOW_LOG=true`, which only the development Compose file sets.
- `sms`: `HttpSmsSender` sends a text through any provider with an HTTP API, chosen with settings only: `AGRIDIRECT_SMS_URL` (https), `AGRIDIRECT_SMS_AUTH` (the whole Authorization header, a secret), `AGRIDIRECT_SMS_CONTENT_TYPE` (`application/json` or `application/x-www-form-urlencoded`) and `AGRIDIRECT_SMS_BODY` (a template with `{to}` and `{text}`, escaped for the content type). In production these come from `SMS_URL`, `SMS_AUTH`, `SMS_CONTENT_TYPE` and `SMS_BODY` in `.env`. The provider is not chosen yet.
- WhatsApp: shown on the phone page as "coming soon"; the server refuses it too.

## Limits on codes

`SendLimiter`: 3 codes per phone in 15 minutes, 10 per IP address in an hour, and 30 seconds between two codes to one phone. "Send the code again" on the code page counts like any other. Codes expire after 5 minutes and allow 5 tries. The counts live in this Keycloak's memory (fine for one Keycloak; they restart from zero when it restarts). The address is the real client address because Keycloak runs with `KC_PROXY_HEADERS=xforwarded` behind Caddy.

## Login pages

The `agridirect` login theme lives in the extension jar (`phone-otp/src/main/resources/theme/agridirect/login/`: our own `template.ftl`, `css/agridirect.css`, Inter as small woff2 files) and is the realm's `loginTheme`. The two code pages are in `theme-resources/templates/`. The app passes the phone as `login_hint`: the code is sent at once and the code page opens, with "Use another number" if it was wrong. A realm that already exists does not re-read the realm file, so set it once with `kcadm.sh update realms/agridirect -s loginTheme=agridirect`. Decision: `docs/architecture/decisions/0004-themed-keycloak-sign-in.md`.

## Commands

```sh
cd phone-otp && mvn verify          # build and test the extension
./scripts/stack.sh up keycloak      # from the repository root: Keycloak on http://localhost:8180/auth
./scripts/stack.sh codes            # read development codes
```

## Still to do

- Admin accounts: second factor (authenticator app) in a conditional flow.
