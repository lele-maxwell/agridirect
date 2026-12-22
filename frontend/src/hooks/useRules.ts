// The platform rules: read for the admin's More list and form, and saved from the form.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, sendJson } from '../api/client';
import type { ApiPack } from '../api/types';
import { useAuth } from '../auth/AuthProvider';

export interface Rules {
  free_listings: number;
  reminder_days: number;
  bundle_days: number;
  /** The bundle packs, smallest first. */
  packs: ApiPack[];
}

export function useRules(enabled: boolean) {
  const { getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['rules'],
    enabled,
    refetchOnMount: 'always',
    queryFn: async () => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      return getJson<Rules>('/admin/rules', token);
    },
  });
}

export function useSaveRules() {
  const { getAccessToken } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (rules: Rules) => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      return sendJson<Rules>('PUT', '/admin/rules', token, rules);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['rules'] });
      // What sellers and the admin's counts show depends on these numbers.
      void client.invalidateQueries({ queryKey: ['quota'] });
      void client.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });
}
