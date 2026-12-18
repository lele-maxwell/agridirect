// The numbers on the admin's overview.
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { ApiOverview } from '../api/types';
import { useAuth } from '../auth/AuthProvider';

export function useAdminOverview(enabled: boolean) {
  const { getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['admin-overview'],
    enabled,
    refetchOnMount: 'always', // the numbers move whenever the admin decides something
    queryFn: async () => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      return getJson<ApiOverview>('/admin/overview', token);
    },
  });
}
