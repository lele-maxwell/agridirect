// The one outbox of this device, and a hook to watch it.
import { useSyncExternalStore } from 'react';

import { flush, type FlushResult } from './run';
import { deviceStore } from './store';
import type { OutboxOp } from './types';

const store = deviceStore();
let items: OutboxOp[] = [];
let flushing = false;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach((l) => l());
const refresh = async () => {
  items = await store.all();
  notify();
};

void refresh().catch(() => undefined);

export async function enqueue(op: OutboxOp): Promise<void> {
  await store.put(op);
  await refresh();
}

/** Sends what is waiting (one run at a time). */
export async function flushQueue(run: (op: OutboxOp) => Promise<void>): Promise<FlushResult | null> {
  if (flushing || items.length === 0) return null;
  flushing = true;
  try {
    return await flush(store, run);
  } finally {
    flushing = false;
    await refresh();
  }
}

/** The items waiting to be sent, oldest first. */
export function useQueued(): OutboxOp[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => items,
    () => items,
  );
}
