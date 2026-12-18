// The admin's stale listings, and the Remind button.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, sendJson } from '../api/client';
import type { ApiStaleListing } from '../api/types';
import { useAuth } from '../auth/AuthProvider';

function useWithToken() {
  const { getAccessToken } = useAuth();
  return async <T>(call: (token: string) => Promise<T>) => {
    const token = await getAccessToken();
    if (!token) throw new Error('not signed in');
    return call(token);
  };
}

export function useStaleListings(enabled: boolean) {
  const withToken = useWithToken();
  return useQuery({
    queryKey: ['admin-stale'],
    enabled,
    refetchOnMount: 'always',
    queryFn: () => withToken((token) => getJson<ApiStaleListing[]>('/admin/stale-listings', token)),
  });
}

export function useRemind() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      withToken((token) => sendJson<void>('POST', `/admin/listings/${id}/remind`, token)),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['admin-stale'] }),
        client.invalidateQueries({ queryKey: ['admin-activity'] }),
      ]),
  });
}
