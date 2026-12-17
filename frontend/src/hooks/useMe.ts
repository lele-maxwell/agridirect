// The signed-in person and their profile (GET /api/v1/me).
import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { ApiMe } from '../api/types';
import { useAuth } from '../auth/AuthProvider';

export function useMe() {
  const { status, user, getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['me', user?.id],
    enabled: status === 'signedIn',
    queryFn: async () => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      return getJson<ApiMe>('/me', token);
    },
  });
}
