// Becoming a seller, and the admin's review of new sellers.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, sendJson } from '../api/client';
import type { ApiMe, ApiRegistration, ApiSellerReview } from '../api/types';
import { useAuth } from '../auth/AuthProvider';

// Runs `call` with a token that works now; throws when signed out.
function useWithToken() {
  const { getAccessToken } = useAuth();
  return async <T>(call: (token: string) => Promise<T>) => {
    const token = await getAccessToken();
    if (!token) throw new Error('not signed in');
    return call(token);
  };
}

export function useRegister() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (reg: ApiRegistration) =>
      withToken((token) => sendJson<ApiMe>('POST', '/me/registration', token, reg)),
    onSuccess: () => client.invalidateQueries({ queryKey: ['me'] }),
  });
}

// A waiting or rejected seller fixes their own details; the account goes back to the queue.
export function useEditRegistration() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (reg: ApiRegistration) =>
      withToken((token) => sendJson<ApiMe>('PUT', '/me/registration', token, reg)),
    onSuccess: () => client.invalidateQueries({ queryKey: ['me'] }),
  });
}

// An approved seller changes the shop name or the place. A real change sends the account back to the team.
export function useEditShop() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (shop: { display_name: string; region: string; town: string }) =>
      withToken((token) => sendJson<ApiMe>('PUT', '/me/shop', token, shop)),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['me'] });
      void client.invalidateQueries({ queryKey: ['my-listings'] });
    },
  });
}

export function useAdminSellers(status: 'pending' | 'active' | 'rejected', enabled: boolean) {
  const withToken = useWithToken();
  return useQuery({
    queryKey: ['admin-sellers', status],
    enabled,
    queryFn: () => withToken((token) => getJson<ApiSellerReview[]>(`/admin/sellers?status=${status}`, token)),
  });
}

export type Decision = 'approve' | 'changes' | 'reject';

// Approve, ask for changes, or reject a seller. The last two carry the reason the seller will read.
export function useReview() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; decision: Decision; reason?: string }) =>
      withToken((token) =>
        sendJson<void>(
          'POST',
          `/admin/sellers/${v.id}/${v.decision}`,
          token,
          v.decision === 'approve' ? undefined : { reason: v.reason },
        ),
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: ['admin-sellers'] }),
  });
}
