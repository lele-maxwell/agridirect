// The admin's list of buyer reports, and what to do with them.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, sendJson } from '../api/client';
import type { ApiReport } from '../api/types';
import { useAuth } from '../auth/AuthProvider';

function useWithToken() {
  const { getAccessToken } = useAuth();
  return async <T>(call: (token: string) => Promise<T>) => {
    const token = await getAccessToken();
    if (!token) throw new Error('not signed in');
    return call(token);
  };
}

export function useAdminReports(status: 'open' | 'handled', enabled: boolean) {
  const withToken = useWithToken();
  return useQuery({
    queryKey: ['admin-reports', status],
    enabled,
    queryFn: () => withToken((token) => getJson<ApiReport[]>(`/admin/reports?status=${status}`, token)),
  });
}

export type ReportAction = 'hide' | 'dismiss' | 'suspend';

// Acts on all the open reports of one listing. Suspending carries the reason the seller will read.
export function useHandleReport() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { listingId: string; action: ReportAction; reason?: string }) =>
      withToken((token) =>
        sendJson<void>(
          'POST',
          `/admin/reports/${v.listingId}/${v.action}`,
          token,
          v.action === 'suspend' ? { reason: v.reason } : undefined,
        ),
      ),
    onSuccess: () =>
      Promise.all(
        ['admin-reports', 'admin-activity', 'admin-users', 'admin-listings'].map((k) =>
          client.invalidateQueries({ queryKey: [k] }),
        ),
      ),
  });
}
