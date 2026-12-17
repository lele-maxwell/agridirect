// A seller's profile photo and certificate, and the admin's link to read a certificate.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Linking } from 'react-native';

import { getJson, sendJson } from '../api/client';
import type { ApiMe } from '../api/types';
import { useAuth } from '../auth/AuthProvider';
import { uploadMedia, type MediaKind } from '../features/sell/mediaUpload';

function useWithToken() {
  const { getAccessToken } = useAuth();
  return async <T>(call: (token: string) => Promise<T>) => {
    const token = await getAccessToken();
    if (!token) throw new Error('not signed in');
    return call(token);
  };
}

// Pick one picture and send it. Resolves to false when the person picked nothing.
export function useSendMedia(kind: MediaKind) {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<boolean> => {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      const asset = result.canceled ? undefined : result.assets[0];
      if (!asset) return false;
      await withToken((token) => uploadMedia(kind, asset, token));
      return true;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['me'] }),
  });
}

export function useRemovePhoto() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => withToken((token) => sendJson<ApiMe>('DELETE', '/me/photo', token)),
    onSuccess: () => client.invalidateQueries({ queryKey: ['me'] }),
  });
}

// Admin: asks for a short-lived link to one seller's certificate and opens it.
export function useViewCertificate() {
  const withToken = useWithToken();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (sellerId: string) => {
      const { url } = await withToken((token) =>
        getJson<{ url: string }>(`/admin/sellers/${sellerId}/certificate`, token),
      );
      await Linking.openURL(url);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['admin-activity'] }),
  });
}
