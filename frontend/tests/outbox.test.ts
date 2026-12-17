import { ApiError } from '../src/api/client';
import { newId } from '../src/features/sell/outbox/ids';
import { flush, shouldRetry, UploadError } from '../src/features/sell/outbox/run';
import { memoryStore } from '../src/features/sell/outbox/store';
import type { OutboxOp } from '../src/features/sell/outbox/types';

const input = {
  category: 'cocoa',
  title: 'Cocoa',
  description: '',
  quantity: 5,
  unit: 'bag',
  min_order_qty: 1,
  price: null,
  available_until: '2027-02-01',
};
const save = (n: number): OutboxOp => ({
  id: `op${n}`,
  kind: 'saveListing',
  clientKey: `key${n}`,
  input,
  send: false,
  queuedAt: n,
});

async function filled(...ns: number[]) {
  const store = memoryStore();
  for (const n of ns) await store.put(save(n));
  return store;
}

describe('outbox', () => {
  it('keeps items in the order they were made', async () => {
    const store = await filled(3, 1, 2);
    expect((await store.all()).map((o) => o.id)).toEqual(['op1', 'op2', 'op3']);
  });

  it('sends everything in order and empties the queue', async () => {
    const store = await filled(1, 2, 3);
    const seen: string[] = [];
    const r = await flush(store, async (op) => void seen.push(op.id));
    expect(seen).toEqual(['op1', 'op2', 'op3']);
    expect(r).toEqual({ sent: 3, dropped: [], stopped: false });
    expect(await store.all()).toEqual([]);
  });

  it('stops at a network problem and keeps that item and the rest', async () => {
    const store = await filled(1, 2, 3);
    const r = await flush(store, async (op) => {
      if (op.id === 'op2') throw new TypeError('Failed to fetch');
    });
    expect(r.sent).toBe(1);
    expect(r.stopped).toBe(true);
    expect((await store.all()).map((o) => o.id)).toEqual(['op2', 'op3']);
  });

  it('drops an item the server refuses and carries on', async () => {
    const store = await filled(1, 2, 3);
    const r = await flush(store, async (op) => {
      if (op.id === 'op2') throw new ApiError(400, 'invalid_quantity');
    });
    expect(r.sent).toBe(2);
    expect(r.dropped.map((o) => o.id)).toEqual(['op2']);
    expect(await store.all()).toEqual([]);
  });

  it('decides what is worth retrying', () => {
    expect(shouldRetry(new TypeError('Failed to fetch'))).toBe(true);
    expect(shouldRetry(new ApiError(503, 'unavailable'))).toBe(true);
    expect(shouldRetry(new ApiError(429, 'slow'))).toBe(true);
    expect(shouldRetry(new UploadError(502))).toBe(true);
    expect(shouldRetry(new ApiError(400, 'invalid_title'))).toBe(false);
    expect(shouldRetry(new ApiError(403, 'forbidden'))).toBe(false);
    expect(shouldRetry(new UploadError(403))).toBe(false);
  });

  it('makes UUID-shaped ids that differ', () => {
    const a = newId();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newId()).not.toBe(a);
  });
});
