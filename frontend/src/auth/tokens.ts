// What the app reads from a Keycloak access token. Display only: the API checks the token itself.

export interface TokenUser {
  id: string;
  phone: string;
  roles: string[];
}

export function claimsOf(accessToken: string): TokenUser | null {
  try {
    const payload = accessToken.split('.')[1];
    const padded = payload
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(payload.length / 4) * 4, '=');
    const claims = JSON.parse(atob(padded)) as {
      sub?: string;
      preferred_username?: string;
      realm_access?: { roles?: string[] };
    };
    if (!claims.sub) return null;
    return {
      id: claims.sub,
      phone: claims.preferred_username ?? '',
      roles: claims.realm_access?.roles ?? [],
    };
  } catch {
    return null;
  }
}
