// The sign-in trip: leave for Keycloak (phone, then code) and come back with a one-time code
// that the app exchanges for tokens. Kept apart from React so it can be tested on its own.
import { authorizeUrl, exchangeCode, type Tokens } from './oidc';
import { challengeFor, randomString } from './pkce';
import { SIGNED_IN_NOTE_KEY, TRIP_KEY, tripStore, WELCOMED_KEY } from './storage';

interface Trip {
  verifier: string;
  state: string;
  returnTo: string;
}

// Keycloak sends people back to the root of the app; the app then opens `returnTo`.
export const redirectUriFor = (origin: string) => `${origin}/`;

/** Remember the trip, then give back the Keycloak address to open. */
export async function beginSignIn(p: {
  origin: string;
  lang: 'en' | 'fr';
  returnTo: string;
  offline?: boolean;
  phone?: string;
}): Promise<string> {
  const verifier = randomString(48);
  const state = randomString(16);
  const trip: Trip = { verifier, state, returnTo: p.returnTo };
  tripStore.set(TRIP_KEY, JSON.stringify(trip));
  tripStore.remove(WELCOMED_KEY); // a new sign-in: the first steps may show again
  tripStore.remove(SIGNED_IN_NOTE_KEY);
  return authorizeUrl({
    origin: p.origin,
    redirectUri: redirectUriFor(p.origin),
    state,
    challenge: await challengeFor(verifier),
    lang: p.lang,
    offline: p.offline,
    phone: p.phone,
  });
}

export type Arrival =
  | { kind: 'none' } // an ordinary page load
  | { kind: 'failed' } // Keycloak answered with an error, or the answer does not match our trip
  | { kind: 'signedIn'; tokens: Tokens; returnTo: string };

/** Called on page load with the address' query string (`?code=...&state=...`). */
export async function completeSignIn(search: string, origin: string): Promise<Arrival> {
  const q = new URLSearchParams(search);
  const code = q.get('code');
  const state = q.get('state');
  if (!code && !q.get('error')) return { kind: 'none' };

  const raw = tripStore.get(TRIP_KEY);
  tripStore.remove(TRIP_KEY); // a trip is used once
  if (!code || !state || !raw) return { kind: 'failed' };
  let trip: Trip;
  try {
    trip = JSON.parse(raw) as Trip;
  } catch {
    return { kind: 'failed' };
  }
  if (trip.state !== state) return { kind: 'failed' }; // not the trip we started
  try {
    const tokens = await exchangeCode({
      code,
      verifier: trip.verifier,
      redirectUri: redirectUriFor(origin),
    });
    return { kind: 'signedIn', tokens, returnTo: trip.returnTo };
  } catch {
    return { kind: 'failed' };
  }
}
