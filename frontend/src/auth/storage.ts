// Where the app keeps the sign-in on this device. Only the id token and who is signed in (display
// only) are stored; the short-lived access token stays in memory and the long-lived refresh token
// never reaches the browser: the API keeps it and gives the device an HttpOnly cookie. When the browser refuses storage
// (private mode), it works for this visit and the person signs in again next time.

const memory = new Map<string, string>();

function area(kind: 'local' | 'session'): Storage | null {
  try {
    return (kind === 'local' ? globalThis.localStorage : globalThis.sessionStorage) ?? null;
  } catch {
    return null;
  }
}

function make(kind: 'local' | 'session') {
  return {
    get(key: string): string | null {
      try {
        return area(kind)?.getItem(key) ?? memory.get(`${kind}:${key}`) ?? null;
      } catch {
        return memory.get(`${kind}:${key}`) ?? null;
      }
    },
    set(key: string, value: string) {
      memory.set(`${kind}:${key}`, value);
      try {
        area(kind)?.setItem(key, value);
      } catch {
        // kept in memory only
      }
    },
    remove(key: string) {
      memory.delete(`${kind}:${key}`);
      try {
        area(kind)?.removeItem(key);
      } catch {
        // nothing to remove
      }
    },
  };
}

/** Lasts until the person signs out. */
export const deviceStore = make('local');
/** Lasts for the one sign-in trip to Keycloak and back. */
export const tripStore = make('session');

export const SESSION_KEY = 'agridirect.session';
export const TRIP_KEY = 'agridirect.signin';
/** Set once the seller has seen or skipped the first steps in this sign-in. */
export const WELCOMED_KEY = 'agridirect.welcomed';
/** Set once the "Signed in as" note has shown in this sign-in. */
export const SIGNED_IN_NOTE_KEY = 'agridirect.signedInNote';
