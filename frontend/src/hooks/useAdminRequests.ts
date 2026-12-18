// Every Call and WhatsApp tap by a buyer, for the admin.
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { ApiAdminRequest } from '../api/types';
import { useAuth } from '../auth/AuthProvider';

export function useAdminRequests(enabled: boolean) {
  const { getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['admin-requests'],
    enabled,
    refetchOnMount: 'always',
    queryFn: async () => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      return getJson<ApiAdminRequest[]>('/admin/requests', token);
    },
  });
}
