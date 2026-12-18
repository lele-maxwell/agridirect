// The Keycloak (OpenID Connect) calls: the sign-in address, code exchange, refresh and sign-out.
import { apiBase } from '../api/config';
import { clientId, realmUrl } from './config';

export interface Tokens {
  accessToken: string;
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
  /** The number already typed in the app: Keycloak sends the code at once. */
  phone?: string;
}): string {
  const q = new URLSearchParams({
    client_id: clientId,
    redirect_uri: p.redirectUri,
    response_type: 'code',
    scope: p.offline ? 'openid offline_access' : 'openid',
    state: p.state,
    code_challenge: p.challenge,
    code_challenge_method: 'S256',
    kc_locale: p.lang,
    ui_locales: p.lang, // the sign-in pages open in the reader's language (Keycloak reads this one first)
  });
  if (p.phone) q.set('login_hint', p.phone);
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
  id_token?: string;
  expires_in: number;
}

/** The API said the device's session is over (or the code was refused). Not the same as "no network". */
export class TokenRefused extends Error {
  constructor(readonly status: number) {
    super(`token request refused: ${status}`);
  }
}

// The code exchange and the renewal go through our API, which keeps the refresh token on the server
// and sets an HttpOnly cookie for this device. The app never sees or stores a refresh token.
async function deviceRequest(path: string, body: unknown, now: number): Promise<Tokens> {
  const res = await fetch(`${apiBase}/api/v1/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'include', // sends and receives the cookie (needed in development, where the API is on another port)
    body: JSON.stringify(body),
  });
  // 400 to 403 is a refusal; anything else (503 when Keycloak is down, no network) is worth trying again later.
  if (res.status >= 400 && res.status <= 403) throw new TokenRefused(res.status);
  if (!res.ok) throw new Error(`token request failed: ${res.status}`);
  const t = (await res.json()) as TokenResponse;
  return {
    accessToken: t.access_token,
    idToken: t.id_token ?? '',
    expiresAt: now + t.expires_in * 1000,
  };
}

export const exchangeCode = (p: { code: string; verifier: string; redirectUri: string }, now = Date.now()) =>
  deviceRequest('session', { code: p.code, code_verifier: p.verifier, redirect_uri: p.redirectUri }, now);

/** A new access token for this device (the cookie says which device). */
export const refreshTokens = (now = Date.now()) => deviceRequest('refresh', {}, now);

/** Ends this device's session on the server and removes the cookie. Best effort. */
export async function endDeviceSession(): Promise<void> {
  try {
    await fetch(`${apiBase}/api/v1/auth/logout`, { method: 'POST', credentials: 'include' });
  } catch {
    // offline: the session ends when the cookie is next used, or is cleaned up later
  }
}
