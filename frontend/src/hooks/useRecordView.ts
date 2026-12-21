import { useEffect } from 'react';

import { postPublic } from '../api/client';
import { deviceStore } from '../auth/storage';

// Tell the API a buyer opened this listing: once per device per listing per day. No one is identified.
export function useRecordView(id: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const key = `agridirect.viewed.${id}`;
    const today = new Date().toISOString().slice(0, 10);
    if (deviceStore.get(key) === today) return;
    deviceStore.set(key, today);
    postPublic(`/listings/${id}/view`).catch(() => deviceStore.remove(key));
  }, [id, enabled]);
}
