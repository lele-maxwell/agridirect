// A seller's Alerts and how many are new since they last looked.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, sendJson } from '../api/client';
import type { ApiAlerts } from '../api/types';
import { useAuth } from '../auth/AuthProvider';
import { sentAt } from '../features/sell/requestTime';

export function useAlerts(enabled: boolean) {
  const { getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['alerts'],
    enabled,
    refetchOnMount: 'always',
    queryFn: async () => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      return getJson<ApiAlerts>('/me/alerts', token);
    },
  });
}

/** Alerts newer than the last time the page was opened. */
export function unseenCount(data?: ApiAlerts): number {
  if (!data) return 0;
  const since = data.seen_at ? Date.parse(sentAt(data.seen_at)) : 0;
  return data.items.filter((a) => Date.parse(sentAt(a.at)) > since).length;
}

export function useMarkAlertsSeen() {
  const { getAccessToken } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      await sendJson<void>('POST', '/me/alerts/seen', token);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['alerts'] }),
  });
}
