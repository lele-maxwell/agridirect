// A buyer reporting a public listing.
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { sendJson } from '../api/client';
import { useAuth } from '../auth/AuthProvider';

export function useSendReport() {
  const { getAccessToken } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (v: { listingId: string; reason: string; buyerName?: string }) => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      return sendJson<void>('POST', '/reports', token, {
        listing_id: v.listingId,
        reason: v.reason,
        buyer_name: v.buyerName,
      });
    },
    // The first report makes the buyer's profile.
    onSuccess: () => client.invalidateQueries({ queryKey: ['me'] }),
  });
}
