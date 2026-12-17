import { useRouter } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Platform } from 'react-native';

import { useLang } from '../hooks/useFormat';
import { beginSignIn, completeSignIn, redirectUriFor } from './flow';
import { logoutUrl, refreshTokens, type Tokens } from './oidc';
import { SESSION_KEY, deviceStore } from './storage';
import { claimsOf, type TokenUser } from './tokens';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

export interface Auth {
  status: AuthStatus;
  user: TokenUser | null;
  /** The last sign-in attempt did not finish. */
  failed: boolean;
  /** Sign-in runs in the web app for now. */
  available: boolean;
  /** `offline` keeps the device signed in without asking for a code again (buyers). */
  signIn: (returnTo?: string, options?: { offline?: boolean }) => Promise<void>;
  signOut: () => void;
  /** A token that works now (renewed if it ran out), or null when signed out. */
  getAccessToken: () => Promise<string | null>;
}

const signedOutAuth: Auth = {
  status: 'signedOut',
  user: null,
  failed: false,
  available: false,
  signIn: async () => {},
  signOut: () => {},
  getAccessToken: async () => null,
};

const AuthContext = createContext<Auth>(signedOutAuth);
export const useAuth = () => useContext(AuthContext);

const isWeb = Platform.OS === 'web' && typeof window !== 'undefined';
const RENEW_BEFORE_MS = 30_000;

interface Stored {
  refreshToken: string;
  idToken: string;
}

const readStored = (): Stored | null => {
  try {
    const raw = deviceStore.get(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Stored) : null;
  } catch {
    return null;
  }
};

// The address as it was when the page loaded: Keycloak's answer (?code=...) arrives in it,
// and the app's own redirect from "/" to "/en" would otherwise remove it first.
const arrivalSearch = isWeb ? window.location.search : '';

// Keeps who is signed in and a working access token, for sellers, admins and buyers.
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const lang = useLang();
  const [status, setStatus] = useState<AuthStatus>(isWeb ? 'loading' : 'signedOut');
  const [user, setUser] = useState<TokenUser | null>(null);
  const [failed, setFailed] = useState(false);
  const tokens = useRef<Tokens | null>(null);
  const renewing = useRef<Promise<string | null> | null>(null);

  const accept = useCallback((t: Tokens) => {
    tokens.current = t;
    deviceStore.set(SESSION_KEY, JSON.stringify({ refreshToken: t.refreshToken, idToken: t.idToken }));
    setUser(claimsOf(t.accessToken));
    setStatus('signedIn');
  }, []);

  const forget = useCallback(() => {
    tokens.current = null;
    deviceStore.remove(SESSION_KEY);
    setUser(null);
    setStatus('signedOut');
  }, []);

  useEffect(() => {
    if (!isWeb) return;
    let cancelled = false;
    (async () => {
      const arrival = await completeSignIn(arrivalSearch, window.location.origin);
      if (cancelled) return;
      if (arrival.kind === 'signedIn') {
        accept(arrival.tokens);
        router.replace(arrival.returnTo as never); // also removes ?code=... from the address
        return;
      }
      if (arrival.kind === 'failed') {
        setFailed(true);
        router.replace(`/${lang}/sell` as never);
      }
      const stored = readStored();
      if (!stored) return setStatus('signedOut');
      try {
        accept(await refreshTokens(stored.refreshToken));
      } catch {
        forget(); // the session ended (signed out elsewhere, or too long ago)
      }
    })();
    return () => {
      cancelled = true;
    };
    // Runs once, when the app opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getAccessToken = useCallback(async () => {
    const current = tokens.current;
    if (!current) return null;
    if (current.expiresAt - RENEW_BEFORE_MS > Date.now()) return current.accessToken;
    renewing.current ??= refreshTokens(current.refreshToken)
      .then((fresh) => {
        accept(fresh);
        return fresh.accessToken;
      })
      .catch(() => {
        forget();
        return null;
      })
      .finally(() => {
        renewing.current = null;
      });
    return renewing.current;
  }, [accept, forget]);

  const signIn = useCallback(
    async (returnTo?: string, options?: { offline?: boolean }) => {
      if (!isWeb) return;
      setFailed(false);
      const url = await beginSignIn({
        origin: window.location.origin,
        lang,
        returnTo: returnTo ?? `/${lang}/sell`,
        offline: options?.offline,
      });
      window.location.assign(url);
    },
    [lang],
  );

  const signOut = useCallback(() => {
    const idToken = tokens.current?.idToken ?? readStored()?.idToken ?? '';
    forget();
    if (isWeb && idToken) {
      // Ends the Keycloak session too, so the next sign-in asks for a code again.
      window.location.assign(
        logoutUrl({
          origin: window.location.origin,
          idToken,
          redirectUri: `${redirectUriFor(window.location.origin)}`,
        }),
      );
    }
  }, [forget]);

  const value = useMemo<Auth>(
    () => ({ status, user, failed, available: isWeb, signIn, signOut, getAccessToken }),
    [status, user, failed, signIn, signOut, getAccessToken],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
