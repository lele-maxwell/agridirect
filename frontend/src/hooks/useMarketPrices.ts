// Market prices: the public table, and the admin's list and Save.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, sendJson } from '../api/client';
import type { ApiPrice } from '../api/types';
import { useAuth } from '../auth/AuthProvider';

export function usePrices() {
  return useQuery({
    queryKey: ['prices'],
    staleTime: 5 * 60_000,
    queryFn: () => getJson<ApiPrice[]>('/prices'),
  });
}

export function useAdminPrices(enabled: boolean) {
  const { getAccessToken } = useAuth();
  return useQuery({
    queryKey: ['admin-prices'],
    enabled,
    refetchOnMount: 'always',
    queryFn: async () => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      return getJson<ApiPrice[]>('/admin/prices', token);
    },
  });
}

export interface PriceEdit {
  slug: string;
  /** null clears the price. */
  price: number | null;
  unit: string;
  market: string;
}

export function useSavePrice() {
  const { getAccessToken } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ slug, ...body }: PriceEdit) => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      return sendJson<void>('PUT', `/admin/prices/${slug}`, token, body);
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['admin-prices'] });
      void client.invalidateQueries({ queryKey: ['prices'] });
    },
  });
}
