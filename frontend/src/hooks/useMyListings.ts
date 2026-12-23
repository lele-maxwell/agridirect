// A seller's own listings, and the admin's review of listings.
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { getJson, sendJson } from '../api/client';
import type {
  ApiListingInput,
  ApiListingReview,
  ApiMyListing,
  ApiQuota,
  ApiSellerRequest,
} from '../api/types';
import { useAuth } from '../auth/AuthProvider';
import { enqueue, flushQueue, useQueued } from '../features/sell/outbox/queue';
import { newId } from '../features/sell/outbox/ids';
import { shouldRetry } from '../features/sell/outbox/run';
import { sendOp } from '../features/sell/outbox/send';
import { uploadPhoto, type ReadyPhoto } from '../features/sell/photoUpload';
import { pickPhotos } from '../features/sell/pickPhotos';

const RETRY_MS = 15000;

// The seller's own list and the public pages all show the photos.
const refreshPhotos = (client: QueryClient) =>
  Promise.all(
    ['my-listings', 'listing', 'listings', 'seller-listings'].map((key) =>
      client.invalidateQueries({ queryKey: [key] }),
    ),
  );

function useWithToken() {
  const { getAccessToken } = useAuth();
  return async <T>(call: (token: string) => Promise<T>) => {
    const token = await getAccessToken();
    if (!token) throw new Error('not signed in');
    return call(token);
  };
}

export function useMyListings(enabled: boolean) {
  const withToken = useWithToken();
  return useQuery({
    queryKey: ['my-listings'],
    enabled,
    queryFn: () => withToken((token) => getJson<ApiMyListing[]>('/me/listings', token)),
  });
}

// Who asked about this seller's produce (Call and WhatsApp taps), newest first.
export function useMyRequests(enabled: boolean) {
  const withToken = useWithToken();
  return useQuery({
    queryKey: ['my-requests'],
    enabled,
    queryFn: () => withToken((token) => getJson<ApiSellerRequest[]>('/me/requests', token)),
  });
}

// How many free listing spaces the seller has left.
export function useQuota(enabled: boolean) {
  const withToken = useWithToken();
  return useQuery({
    queryKey: ['quota'],
    enabled,
    queryFn: () => withToken((token) => getJson<ApiQuota>('/me/quota', token)),
  });
}

// Creates a draft (no id) or changes one (id). With `send`, it is then sent for review.
// With no network the change is kept on the device and sent later: the result is then null.
export function useSaveListing() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id?: string; input: ApiListingInput; send: boolean; photos?: ReadyPhoto[] }) => {
      const op = {
        id: newId(),
        kind: 'saveListing' as const,
        clientKey: newId(),
        listingId: v.id,
        input: v.input,
        send: v.send,
        photos: (v.photos ?? []).map(({ blob, small }) => ({ clientId: newId(), blob, small })),
        queuedAt: Date.now(),
      };
      try {
        return await withToken((token) => sendOp(op, token));
      } catch (error) {
        if (!shouldRetry(error)) throw error;
        await enqueue(op);
        return null;
      }
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['my-listings'] }),
  });
}
export function useAdminListings(status: 'pending_review' | 'active' | 'rejected', enabled: boolean) {
  const withToken = useWithToken();
  return useQuery({
    queryKey: ['admin-listings', status],
    enabled,
    queryFn: () =>
      withToken((token) => getJson<ApiListingReview[]>(`/admin/listings?status=${status}`, token)),
  });
}

export function useReviewListing() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; approve: boolean }) =>
      withToken((token) =>
        sendJson<void>('POST', `/admin/listings/${v.id}/${v.approve ? 'approve' : 'reject'}`, token),
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: ['admin-listings'] }),
  });
}

// Choose photos from the phone (or computer), up to `room`, and send them to the listing one by one.
// With no network the shrunk photos are kept on the device and sent later ("queued").
export function useAddPhoto(listingId: string) {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (room: number) => {
      const picked = await pickPhotos(room);
      let failed = picked.failed;
      let queued = false;
      for (const { blob, small } of picked.photos) {
        const clientId = newId();
        try {
          await withToken((token) => uploadPhoto(listingId, { blob, small }, clientId, token));
        } catch (error) {
          if (shouldRetry(error)) {
            await enqueue({
              id: newId(),
              kind: 'addPhoto',
              listingId,
              clientId,
              blob,
              small,
              queuedAt: Date.now(),
            });
            queued = true;
          } else {
            failed += 1;
          }
        }
      }
      return { failed, queued, leftOut: picked.leftOut };
    },
    onSuccess: () => refreshPhotos(client),
  });
}

// Sends whatever is waiting in the outbox whenever the device is online and the seller is signed in.
export function useOutboxSync(enabled: boolean, online: boolean) {
  const withToken = useWithToken();
  const client = useQueryClient();
  const waiting = useQueued().length;
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled || !online || waiting === 0) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void flushQueue(async (op) => {
      await withToken((token) => sendOp(op, token));
    }).then((r) => {
      if (r && r.sent > 0) void client.invalidateQueries({ queryKey: ['my-listings'] });
      // Still stuck (the phone says online but the server is not reachable): try again soon.
      if (r?.stopped) timer = setTimeout(() => setAttempt((n) => n + 1), RETRY_MS);
    });
    return () => clearTimeout(timer);
    // withToken is rebuilt each render; the triggers are the values below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, online, waiting, attempt]);
}

export function useRemovePhoto(listingId: string) {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (photoId: string) =>
      withToken((token) =>
        sendJson<ApiMyListing>('DELETE', `/me/listings/${listingId}/photos/${photoId}`, token),
      ),
    onSuccess: () => refreshPhotos(client),
  });
}

export type ListingAction = 'pause' | 'resume' | 'sold' | 'renew' | 'confirm';

// Pause, resume, mark sold out or renew a listing that is already live (needs the network).
export function useListingAction() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; action: ListingAction }) =>
      withToken((token) =>
        sendJson<ApiMyListing>('POST', `/me/listings/${v.id}/action`, token, { action: v.action }),
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: ['my-listings'] }),
  });
}

// Deletes a listing for good; this frees one of the seller's listing spaces.
export function useDeleteListing() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => withToken((token) => sendJson<void>('DELETE', `/me/listings/${id}`, token)),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['my-listings'] }),
        client.invalidateQueries({ queryKey: ['quota'] }),
      ]),
  });
}
