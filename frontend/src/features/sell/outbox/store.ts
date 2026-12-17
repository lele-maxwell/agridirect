import type { OutboxOp, OutboxStore } from './types';

/** Keeps the queue in memory only (tests, and browsers that refuse storage). */
export function memoryStore(): OutboxStore {
  const ops = new Map<string, OutboxOp>();
  return {
    all: async () => [...ops.values()].sort((a, b) => a.queuedAt - b.queuedAt),
    put: async (op) => void ops.set(op.id, op),
    remove: async (id) => void ops.delete(id),
  };
}

const DB = 'agridirect-outbox';
const TABLE = 'ops';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(TABLE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function done<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Survives closing the browser (IndexedDB, which also holds photos). */
function indexedDbStore(): OutboxStore {
  const table = async (mode: IDBTransactionMode) =>
    (await open()).transaction(TABLE, mode).objectStore(TABLE);
  return {
    all: async () => {
      const found = await done((await table('readonly')).getAll() as IDBRequest<OutboxOp[]>);
      return found.sort((a, b) => a.queuedAt - b.queuedAt);
    },
    put: async (op) => void (await done((await table('readwrite')).put(op))),
    remove: async (id) => void (await done((await table('readwrite')).delete(id))),
  };
}

export function deviceStore(): OutboxStore {
  try {
    if (typeof indexedDB !== 'undefined') return indexedDbStore();
  } catch {
    // fall through
  }
  return memoryStore();
}
