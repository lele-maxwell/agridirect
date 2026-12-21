// The admin's updates for sellers: the list, Post and Remove.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, sendJson } from '../api/client';
import { useAuth } from '../auth/AuthProvider';

export interface TeamUpdate {
  id: string;
  title: string;
  body: string;
  created_at: string;
}

export function useTeamUpdates(enabled: boolean) {
  const { getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['team-updates'],
    enabled,
    refetchOnMount: 'always',
    queryFn: async () => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      return getJson<TeamUpdate[]>('/admin/updates', token);
    },
  });
}

function useChange<V>(run: (token: string, v: V) => Promise<void>) {
  const { getAccessToken } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (v: V) => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      await run(token, v);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['team-updates'] }),
  });
}

export const usePostUpdate = () =>
  useChange<{ title: string; body: string }>((token, v) =>
    sendJson<void>('POST', '/admin/updates', token, v),
  );

export const useRemoveUpdate = () =>
  useChange<string>((token, id) => sendJson<void>('DELETE', `/admin/updates/${id}`, token));
