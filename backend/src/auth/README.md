# backend/src/auth/

Checks the Keycloak access token sent by the app (against Keycloak's public keys) and reads the user id and role from it, never from the request body. Codes and sessions are handled by Keycloak, never here.

`Verifier` (verifier.rs) checks signature, issuer, expiry and the client; `AuthUser` is what a handler asks for to require sign-in. Keys are fetched from Keycloak when a token names a key we do not have yet.
