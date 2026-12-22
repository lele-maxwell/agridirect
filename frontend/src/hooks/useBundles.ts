// Bundles: the offer, buying one, following the payment (seller), and the list (admin).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, sendJson } from '../api/client';
import type { ApiAdminBundles, ApiBundleOffer, ApiBundlePurchase, ApiPack } from '../api/types';
import { useAuth } from '../auth/AuthProvider';

function useWithToken() {
  const { getAccessToken } = useAuth();
  return async <T>(call: (token: string) => Promise<T>) => {
    const token = await getAccessToken();
    if (!token) throw new Error('not signed in');
    return call(token);
  };
}

export const WAITING = ['pending', 'processing'];

export function useBundleOffer(enabled: boolean) {
  const withToken = useWithToken();
  return useQuery({
    queryKey: ['bundle-offer'],
    enabled,
    refetchOnMount: 'always',
    queryFn: () => withToken((token) => getJson<ApiBundleOffer>('/bundles/offer', token)),
  });
}

// Starts a payment: the seller's phone then asks for the Mobile Money PIN.
export function useStartBundle() {
  const withToken = useWithToken();
  return useMutation({
    mutationFn: (v: { channel: 'mtn' | 'orange'; phone: string } & ApiPack) =>
      withToken((token) => sendJson<ApiBundlePurchase>('POST', '/bundles/purchases', token, v)),
  });
}

// Follows one payment every 3 seconds while it waits. When it is paid, the limit changes at once.
export function useBundlePurchase(id: string | null) {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useQuery({
    queryKey: ['bundle-purchase', id],
    enabled: id !== null,
    refetchInterval: (query) =>
      query.state.data && !WAITING.includes(query.state.data.status) ? false : 3000,
    queryFn: async () => {
      const p = await withToken((token) => getJson<ApiBundlePurchase>(`/bundles/purchases/${id}`, token));
      if (p.status === 'paid') {
        void client.invalidateQueries({ queryKey: ['quota'] });
        void client.invalidateQueries({ queryKey: ['my-listings'] });
        void client.invalidateQueries({ queryKey: ['alerts'] });
      }
      return p;
    },
  });
}

export function useAdminBundles(enabled: boolean) {
  const withToken = useWithToken();
  return useQuery({
    queryKey: ['admin-bundles'],
    enabled,
    refetchOnMount: 'always',
    queryFn: () => withToken((token) => getJson<ApiAdminBundles>('/admin/bundles', token)),
  });
}
