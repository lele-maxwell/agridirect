// Logging a buyer's Call or WhatsApp tap and getting the seller's number back.
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { sendJson } from '../api/client';
import type { ApiContactReply } from '../api/types';
import { useAuth } from '../auth/AuthProvider';

export interface ContactTarget {
  listingId?: string;
  sellerId?: string;
}

export function useContactRequest() {
  const { getAccessToken } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (v: ContactTarget & { channel: 'call' | 'whatsapp'; buyerName?: string }) => {
      const token = await getAccessToken();
      if (!token) throw new Error('not signed in');
      return sendJson<ApiContactReply>('POST', '/contact-requests', token, {
        listing_id: v.listingId,
        seller_id: v.listingId ? undefined : v.sellerId,
        channel: v.channel,
        buyer_name: v.buyerName,
      });
    },
    // The first request makes the buyer's profile.
    onSuccess: () => client.invalidateQueries({ queryKey: ['me'] }),
  });
}
