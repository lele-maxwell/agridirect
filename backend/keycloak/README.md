# backend/keycloak/ – sign-in

Keycloak 26 (`quay.io/keycloak/keycloak:26.8.3`) with our own phone + one-time code extension, built in optimized mode into the `agridirect-keycloak` image. Nobody has a password: farmers, cooperatives and buyers sign in with their phone number and a code.

| Path | What it is |
|---|---|
| `Dockerfile` | Builds the extension with Maven, then Keycloak with it (PostgreSQL, health checks, served under `/auth`). |
| `phone-otp/` | The extension (Java 21, Maven). Adds the "AgriDirect phone OTP" step: phone number, then a 6-digit code; finds or creates the user by phone. |
| `realm/agridirect-realm.json` | The `agridirect` realm, imported at start if it does not exist yet: roles `farmer`, `cooperative`, `buyer`, `admin`, the public `agridirect-frontend` client (PKCE; its `basic` scope puts the user id, `sub`, in tokens, which the API needs), the `agridirect-backend` client, the phone sign-in flow, brute-force protection, 365-day offline sessions for buyers. Values like `${AGRIDIRECT_PUBLIC_URL}` come from environment variables. |

Why our own extension: the community keycloak-phone-provider only supports Keycloak 21 (see `docs/architecture/architecture.md`, "Auth").

## The OTP channel (open decision)

The code is sent by an `OtpSender`, picked with `AGRIDIRECT_OTP_CHANNEL`:

- `log` (development only): writes the code to the Keycloak log. Refused unless `AGRIDIRECT_OTP_ALLOW_LOG=true`, which only the development Compose file sets.
- `sms` / `whatsapp`: **not built yet**. Add the sender in `phone-otp/src/main/java/.../OtpSender.java` once the provider is chosen.

## Commands

```sh
cd phone-otp && mvn verify          # build and test the extension
./scripts/stack.sh up keycloak      # from the repository root: Keycloak on http://localhost:8180/auth
./scripts/stack.sh codes            # read development codes
```

## Still to do

- Rate limits: 3 codes per phone per 15 minutes, 10 per IP per hour.
- Admin accounts: second factor (authenticator app) in a conditional flow.
- Themed login pages that match the app.
