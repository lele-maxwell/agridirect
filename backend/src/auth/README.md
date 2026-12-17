# backend/src/auth/

Checks the Keycloak access token sent by the app (against Keycloak's public keys) and reads the user id and role from it, never from the request body. Codes and sessions are handled by Keycloak, never here.
