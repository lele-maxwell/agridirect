// Keeps the seller's own data on the device so the Sell screen opens with no network: the account,
// the list of their listings and their free spaces. Loaded again when the app opens and removed
// on sign out. Public data is kept by the service worker instead.
import type { QueryClient, QueryKey } from '@tanstack/react-query';

import { deviceStore } from '../auth/storage';

const KEY = 'agridirect.saved-queries';
const SAVED = new Set(['me', 'my-listings', 'quota', 'my-requests']);

type Saved = Record<string, { key: QueryKey; data: unknown }>;

const read = (): Saved => {
  try {
    const raw = deviceStore.get(KEY);
    return raw ? (JSON.parse(raw) as Saved) : {};
  } catch {
    return {};
  }
};

/** Puts back what was saved last time. Old on purpose, so it is fetched again once online. */
export function restoreQueries(client: QueryClient) {
  for (const { key, data } of Object.values(read())) client.setQueryData(key, data, { updatedAt: 0 });
}

/** From now on, every successful load of the saved kinds is copied to the device. */
export function persistQueries(client: QueryClient): () => void {
  return client.getQueryCache().subscribe((event) => {
    const { query } = event;
    if (event.type !== 'updated' || event.action.type !== 'success') return;
    if (!SAVED.has(String(query.queryKey[0]))) return;
    const saved = read();
    saved[JSON.stringify(query.queryKey)] = { key: query.queryKey, data: query.state.data };
    try {
      deviceStore.set(KEY, JSON.stringify(saved));
    } catch {
      // storage full or refused: the app just works online only
    }
  });
}

export function clearPersisted() {
  deviceStore.remove(KEY);
}
