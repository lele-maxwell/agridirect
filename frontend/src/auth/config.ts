// Where Keycloak lives, as the browser reaches it. In production it shares the app's address
// (the proxy serves /auth), so the default is relative. In development compose.yaml sets
// EXPO_PUBLIC_KEYCLOAK_URL to http://localhost:8180/auth/realms/agridirect.
export const realmUrl = (process.env.EXPO_PUBLIC_KEYCLOAK_URL || '/auth/realms/agridirect').replace(
  /\/+$/,
  '',
);

// The app's public Keycloak client (PKCE, no secret).
export const clientId = 'agridirect-frontend';
