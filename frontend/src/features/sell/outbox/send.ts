// What each kind of queued item does when it is finally sent.
import { sendJson } from '../../../api/client';
import type { ApiMyListing } from '../../../api/types';
import { uploadBlob } from '../photoUpload';
import { shouldRetry } from './run';
import type { OutboxOp } from './types';

export async function sendOp(op: OutboxOp, token: string): Promise<ApiMyListing> {
  if (op.kind === 'addPhoto') return uploadBlob(op.listingId, op.blob, op.clientId, token);
  let saved = op.listingId
    ? await sendJson<ApiMyListing>('PUT', `/me/listings/${op.listingId}`, token, op.input)
    : await sendJson<ApiMyListing>('POST', '/me/listings', token, {
        ...op.input,
        client_key: op.clientKey,
      });
  // Photos go before the review: a listing in review takes no more photos.
  let refused = false;
  for (const p of op.photos ?? []) {
    try {
      saved = await uploadBlob(saved.id, p.blob, p.clientId, token);
    } catch (error) {
      if (shouldRetry(error)) throw error; // the whole item is tried again; nothing is added twice
      refused = true;
    }
  }
  if (refused) return saved; // stays a draft, so the seller can add the photo again
  return op.send ? sendJson<ApiMyListing>('POST', `/me/listings/${saved.id}/submit`, token) : saved;
}
