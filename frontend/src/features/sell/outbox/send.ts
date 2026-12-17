// What each kind of queued item does when it is finally sent.
import { sendJson } from '../../../api/client';
import type { ApiMyListing } from '../../../api/types';
import { uploadBlob } from '../photoUpload';
import type { OutboxOp } from './types';

export async function sendOp(op: OutboxOp, token: string): Promise<ApiMyListing> {
  if (op.kind === 'addPhoto') return uploadBlob(op.listingId, op.blob, op.clientId, token);
  const saved = op.listingId
    ? await sendJson<ApiMyListing>('PUT', `/me/listings/${op.listingId}`, token, op.input)
    : await sendJson<ApiMyListing>('POST', '/me/listings', token, {
        ...op.input,
        client_key: op.clientKey,
      });
  return op.send ? sendJson<ApiMyListing>('POST', `/me/listings/${saved.id}/submit`, token) : saved;
}
