// Sending the queue: oldest first. A network problem stops the run (try again later, order kept);
// a refusal from the server drops that one item (it can never work) and goes on.
import { ApiError } from '../../../api/client';
import type { OutboxOp, OutboxStore } from './types';

export class UploadError extends Error {
  constructor(readonly status: number) {
    super(`upload failed: ${status}`);
  }
}

/** Should this failure be tried again later? Network trouble and server errors yes; refusals no. */
export function shouldRetry(error: unknown): boolean {
  if (error instanceof ApiError) return error.status >= 500 || error.status === 408 || error.status === 429;
  if (error instanceof UploadError)
    return error.status >= 500 || error.status === 408 || error.status === 429;
  return true; // fetch failed, timed out, or there is no sign-in yet
}

export interface FlushResult {
  sent: number;
  dropped: OutboxOp[];
  /** Stopped early because of a network problem. */
  stopped: boolean;
}

export async function flush(store: OutboxStore, run: (op: OutboxOp) => Promise<void>): Promise<FlushResult> {
  const result: FlushResult = { sent: 0, dropped: [], stopped: false };
  for (const op of await store.all()) {
    try {
      await run(op);
      await store.remove(op.id);
      result.sent += 1;
    } catch (error) {
      if (shouldRetry(error)) {
        result.stopped = true;
        break;
      }
      await store.remove(op.id);
      result.dropped.push(op);
    }
  }
  return result;
}
