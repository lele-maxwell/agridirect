// A Call or WhatsApp tap that is waiting for the buyer to confirm their phone. Sign-in leaves
// the app and comes back, so what they wanted is kept for the trip (this tab only).
import { tripStore } from '../../auth/storage';
import type { Channel } from './links';

const KEY = 'agridirect.pending-contact';

export interface Pending {
  channel: Channel;
  /** The name typed before the code, used to make the buyer's profile. */
  name: string;
  /** The page they were on, so the contact carries on there. */
  path: string;
}

export function keepPending(p: Pending) {
  tripStore.set(KEY, JSON.stringify(p));
}

export function readPending(path: string): Pending | null {
  try {
    const raw = tripStore.get(KEY);
    const p = raw ? (JSON.parse(raw) as Pending) : null;
    return p && p.path === path && (p.channel === 'call' || p.channel === 'whatsapp') ? p : null;
  } catch {
    return null;
  }
}

export const clearPending = () => tripStore.remove(KEY);
