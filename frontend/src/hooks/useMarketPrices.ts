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

export interface PriceRow {
  slug: string;
  price: number;
  unit: string;
  market: string;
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
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['admin-prices'] });
      void client.invalidateQueries({ queryKey: ['prices'] });
      void client.invalidateQueries({ queryKey: ['admin-catalog'] });
      void client.invalidateQueries({ queryKey: ['catalog'] });
    },
  });
}

/** Publish the rows the admin changed. */
export const usePublishPrices = () =>
  useChange<{ source: string; items: PriceRow[] }>((token, v) =>
    sendJson<void>('PUT', '/admin/prices', token, v),
  );

/** A new product with its first price. */
export const useAddProduct = () =>
  useChange<{ name: string; price: number; unit: string; market: string; source: string }>((token, v) =>
    sendJson<void>('POST', '/admin/prices', token, v),
  );
