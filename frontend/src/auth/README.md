# auth

Sign-in for sellers, cooperatives and admins (Keycloak, OpenID Connect with PKCE).

- `flow.ts`: the sign-in trip out to Keycloak and back (testable, no React).
- `oidc.ts`: the Keycloak calls (address, code exchange, refresh, sign-out).
- `pkce.ts`, `tokens.ts`, `storage.ts`: PKCE values, reading token claims, device storage.
- `AuthProvider.tsx`: keeps who is signed in and a working access token; `useAuth()` for screens.

Screens never call Keycloak or store tokens themselves. Data calls get a token from `useAuth().getAccessToken()`
(see `hooks/useMe.ts`). The API checks every token again; what the app reads from a token is for display only.
