import { beginSignIn, completeSignIn } from '../flow';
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

  it('exchanges the code for tokens when the state matches', async () => {
    const url = new URL(await beginSignIn({ origin, lang: 'en', returnTo: '/en/sell' }));
    const state = url.searchParams.get('state') ?? '';
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: 'a', refresh_token: 'r', id_token: 'i', expires_in: 300 }),
    });
    globalThis.fetch = fetchMock as never;
    const arrival = await completeSignIn(`?code=abc&state=${state}`, origin);
    expect(arrival.kind).toBe('signedIn');
    const body = String((fetchMock.mock.calls[0][1] as { body: string }).body);
    expect(body).toContain('grant_type=authorization_code');
    expect(body).toContain('code_verifier=');
    // a trip is used once
    expect((await completeSignIn(`?code=abc&state=${state}`, origin)).kind).toBe('failed');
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
