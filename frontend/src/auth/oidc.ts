// The Keycloak (OpenID Connect) calls: the sign-in address, code exchange, refresh and sign-out.
import { clientId, realmUrl } from './config';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  idToken: string;
  /** When the access token stops working, in milliseconds since 1970. */
  expiresAt: number;
}

const endpoint = (path: string) => `${realmUrl}/protocol/openid-connect/${path}`;

// Keycloak wants an absolute address when it sends people back; ours may be relative.
const absolute = (url: string, origin: string) => new URL(url, origin).toString();

export function authorizeUrl(p: {
  origin: string;
  redirectUri: string;
  state: string;
  challenge: string;
  lang: 'en' | 'fr';
  /** Ask for a long-lived device session (buyers: one code per device). */
  offline?: boolean;
}): string {
  const q = new URLSearchParams({
    client_id: clientId,
    redirect_uri: p.redirectUri,
    response_type: 'code',
    scope: p.offline ? 'openid offline_access' : 'openid',
    state: p.state,
    code_challenge: p.challenge,
    code_challenge_method: 'S256',
    kc_locale: p.lang, // the sign-in pages open in the reader's language
  });
  return `${absolute(endpoint('auth'), p.origin)}?${q.toString()}`;
}

export function logoutUrl(p: { origin: string; idToken: string; redirectUri: string }): string {
  const q = new URLSearchParams({
    client_id: clientId,
    id_token_hint: p.idToken,
    post_logout_redirect_uri: p.redirectUri,
  });
  return `${absolute(endpoint('logout'), p.origin)}?${q.toString()}`;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  id_token?: string;
  expires_in: number;
}

/** Keycloak said no (the session ended or was signed out elsewhere). Not the same as "no network". */
export class TokenRefused extends Error {
  constructor(readonly status: number) {
    super(`token request refused: ${status}`);
  }
}

async function tokenRequest(body: Record<string, string>, now: number): Promise<Tokens> {
  const res = await fetch(endpoint('token'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, ...body }).toString(),
  });
  // 400 to 403 is Keycloak refusing; anything else (5xx, no network) is worth trying again later.
  if (res.status >= 400 && res.status <= 403) throw new TokenRefused(res.status);
  if (!res.ok) throw new Error(`token request failed: ${res.status}`);
  const t = (await res.json()) as TokenResponse;
  return {
    accessToken: t.access_token,
    refreshToken: t.refresh_token,
    idToken: t.id_token ?? '',
    expiresAt: now + t.expires_in * 1000,
  };
}

export const exchangeCode = (p: { code: string; verifier: string; redirectUri: string }, now = Date.now()) =>
  tokenRequest(
    {
      grant_type: 'authorization_code',
      code: p.code,
      code_verifier: p.verifier,
      redirect_uri: p.redirectUri,
    },
    now,
  );

export const refreshTokens = (refreshToken: string, now = Date.now()) =>
  tokenRequest({ grant_type: 'refresh_token', refresh_token: refreshToken }, now);
