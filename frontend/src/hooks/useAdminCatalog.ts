// The admin's categories and regions: the list, the switches and Add.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, sendJson } from '../api/client';
import { useAuth } from '../auth/AuthProvider';

export interface AdminCatalogItem {
  slug: string;
  name: { en: string; fr: string };
  active: boolean;
  used: number;
}

export interface AdminCatalog {
  categories: AdminCatalogItem[];
  regions: AdminCatalogItem[];
}

function useWithToken() {
  const { getAccessToken } = useAuth();
  return async <T>(call: (token: string) => Promise<T>) => {
    const token = await getAccessToken();
    if (!token) throw new Error('not signed in');
    return call(token);
  };
}

export function useAdminCatalog(enabled: boolean) {
  const withToken = useWithToken();
  return useQuery({
    queryKey: ['admin-catalog'],
    enabled,
    refetchOnMount: 'always',
    queryFn: () => withToken((token) => getJson<AdminCatalog>('/admin/catalog', token)),
  });
}

function useChange<V>(run: (token: string, v: V) => Promise<void>) {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: V) => withToken((token) => run(token, v)),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['admin-catalog'] });
      void client.invalidateQueries({ queryKey: ['catalog'] }); // the app's own lists
    },
  });
}

export const useSetCategory = () =>
  useChange<{ slug: string; active: boolean }>((token, v) =>
    sendJson<void>('PUT', `/admin/categories/${v.slug}/active`, token, { active: v.active }),
  );

export const useSetRegion = () =>
  useChange<{ slug: string; active: boolean }>((token, v) =>
    sendJson<void>('PUT', `/admin/regions/${v.slug}/active`, token, { active: v.active }),
  );

export const useAddCategory = () =>
  useChange<{ name_en: string }>((token, v) => sendJson<void>('POST', '/admin/categories', token, v));
