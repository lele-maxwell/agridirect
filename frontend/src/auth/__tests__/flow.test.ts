import { beginSignIn, completeSignIn } from '../flow';
import { refreshTokens, TokenRefused } from '../oidc';
import { challengeFor } from '../pkce';
import { claimsOf } from '../tokens';

const origin = 'http://localhost:8080';

function jwt(claims: object) {
  const b = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${b({ alg: 'RS256' })}.${b(claims)}.sig`;
}

describe('PKCE', () => {
  it('matches the RFC 7636 example', async () => {
    expect(await challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });
});

describe('sign-in trip', () => {
  it('starts with a PKCE challenge and the language', async () => {
    const url = new URL(await beginSignIn({ origin, lang: 'fr', returnTo: '/fr/sell' }));
    expect(url.pathname).toBe('/auth/realms/agridirect/protocol/openid-connect/auth');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('kc_locale')).toBe('fr');
    expect(url.searchParams.get('client_id')).toBe('agridirect-frontend');
  });

  it('ignores an ordinary page load', async () => {
    expect((await completeSignIn('', origin)).kind).toBe('none');
  });

  it('refuses an answer that is not for our trip', async () => {
    await beginSignIn({ origin, lang: 'en', returnTo: '/en/sell' });
    expect((await completeSignIn('?code=abc&state=wrong', origin)).kind).toBe('failed');
  });

  it('fails when Keycloak reports an error, and when there was no trip', async () => {
    expect((await completeSignIn('?error=access_denied', origin)).kind).toBe('failed');
    expect((await completeSignIn('?code=abc&state=x', origin)).kind).toBe('failed');
  });

  it('hands the typed phone number to the sign-in as login_hint, and only then', async () => {
    const withPhone = new URL(
      await beginSignIn({ origin, lang: 'en', returnTo: '/en/sell', phone: '+237677000000' }),
    );
    expect(withPhone.searchParams.get('login_hint')).toBe('+237677000000');
    expect(withPhone.searchParams.get('ui_locales')).toBe('en');
    const without = new URL(await beginSignIn({ origin, lang: 'en', returnTo: '/en/sell' }));
    expect(without.searchParams.has('login_hint')).toBe(false);
  });

  it('exchanges the code for tokens when the state matches', async () => {
    const url = new URL(await beginSignIn({ origin, lang: 'en', returnTo: '/en/sell' }));
    const state = url.searchParams.get('state') ?? '';
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: 'a', id_token: 'i', expires_in: 300 }),
    });
    globalThis.fetch = fetchMock as never;
    const arrival = await completeSignIn(`?code=abc&state=${state}`, origin);
    expect(arrival.kind).toBe('signedIn');
    // The code goes to our API (which holds the refresh token), with the cookie allowed.
    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/v1/auth/session');
    const init = fetchMock.mock.calls[0][1] as { body: string; credentials: string };
    expect(init.credentials).toBe('include');
    expect(JSON.parse(init.body)).toMatchObject({ code: 'abc', redirect_uri: `${origin}/` });
    expect(JSON.parse(init.body).code_verifier).toBeTruthy();
    if (arrival.kind === 'signedIn') expect(Object.keys(arrival.tokens)).not.toContain('refreshToken');
    // a trip is used once
    expect((await completeSignIn(`?code=abc&state=${state}`, origin)).kind).toBe('failed');
  });
});

describe('device session', () => {
  it('a refusal ends the session, a server problem does not', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 }) as never;
    await expect(refreshTokens()).rejects.toBeInstanceOf(TokenRefused);
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 }) as never;
    await expect(refreshTokens()).rejects.not.toBeInstanceOf(TokenRefused);
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('offline')) as never;
    await expect(refreshTokens()).rejects.not.toBeInstanceOf(TokenRefused);
  });
});

describe('token claims', () => {
  it('reads the user, phone and roles', () => {
    const t = jwt({ sub: 'u1', preferred_username: '+237000000001', realm_access: { roles: ['farmer'] } });
    expect(claimsOf(t)).toEqual({ id: 'u1', phone: '+237000000001', roles: ['farmer'] });
  });
  it('gives null for junk or a token without a user id', () => {
    expect(claimsOf('junk')).toBeNull();
    expect(claimsOf(jwt({ preferred_username: 'x' }))).toBeNull();
  });
});
