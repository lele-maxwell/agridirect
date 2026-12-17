// A seller's own listings, and the admin's review of listings.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as ImagePicker from 'expo-image-picker';

import { getJson, sendJson } from '../api/client';
import type { ApiListingInput, ApiListingReview, ApiMyListing } from '../api/types';
import { useAuth } from '../auth/AuthProvider';
import { uploadPhoto } from '../features/sell/photoUpload';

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

// Creates a draft (no id) or changes one (id). With `send`, it is then sent for review.
export function useSaveListing() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { id?: string; input: ApiListingInput; send: boolean }) =>
      withToken(async (token) => {
        const saved = v.id
          ? await sendJson<ApiMyListing>('PUT', `/me/listings/${v.id}`, token, v.input)
          : await sendJson<ApiMyListing>('POST', '/me/listings', token, v.input);
        return v.send ? sendJson<ApiMyListing>('POST', `/me/listings/${saved.id}/submit`, token) : saved;
      }),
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

// Choose a photo from the phone (or computer) and send it to the listing. Resolves to false if
// the person closed the chooser without picking.
export function useAddPhoto(listingId: string) {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      const asset = result.canceled ? undefined : result.assets[0];
      if (!asset) return false;
      await withToken((token) => uploadPhoto(listingId, asset, token));
      return true;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['my-listings'] }),
  });
}

export function useRemovePhoto(listingId: string) {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (photoId: string) =>
      withToken((token) =>
        sendJson<ApiMyListing>('DELETE', `/me/listings/${listingId}/photos/${photoId}`, token),
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: ['my-listings'] }),
  });
}
