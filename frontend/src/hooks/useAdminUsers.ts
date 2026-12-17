// The admin's users list, suspending and blocking, and the activity log.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, sendJson } from '../api/client';
import type { ApiActivity, ApiAdminUser } from '../api/types';
import { useAuth } from '../auth/AuthProvider';

function useWithToken() {
  const { getAccessToken } = useAuth();
  return async <T>(call: (token: string) => Promise<T>) => {
    const token = await getAccessToken();
    if (!token) throw new Error('not signed in');
    return call(token);
  };
}

export type UserKind = 'all' | 'farmer' | 'cooperative' | 'buyer' | 'pending' | 'suspended';

export function useAdminUsers(kind: UserKind, search: string, enabled: boolean) {
  const withToken = useWithToken();
  return useQuery({
    queryKey: ['admin-users', kind, search],
    enabled,
    queryFn: () =>
      withToken((token) =>
        getJson<ApiAdminUser[]>(`/admin/users?kind=${kind}&q=${encodeURIComponent(search)}`, token),
      ),
  });
}

// Suspend (with a reason) or reactivate an account. Blocking a buyer is the same call.
export function useSuspend() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; suspend: boolean; reason?: string }) =>
      withToken((token) =>
        sendJson<void>(
          'POST',
          `/admin/users/${v.id}/${v.suspend ? 'suspend' : 'reactivate'}`,
          token,
          v.suspend ? { reason: v.reason } : undefined,
        ),
      ),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['admin-users'] }),
        client.invalidateQueries({ queryKey: ['admin-activity'] }),
      ]),
  });
}

export function useActivity(enabled: boolean) {
  const withToken = useWithToken();
  return useQuery({
    queryKey: ['admin-activity'],
    enabled,
    queryFn: () => withToken((token) => getJson<ApiActivity[]>('/admin/activity', token)),
  });
}
