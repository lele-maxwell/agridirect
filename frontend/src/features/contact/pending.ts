// A Call or WhatsApp tap that is waiting for the buyer to confirm their phone. Sign-in leaves
// the app and comes back, so what they wanted is kept for the trip (this tab only).
import { tripStore } from '../../auth/storage';
import type { Channel } from './links';

const KEY = 'agridirect.pending-contact';

export interface Pending {
  channel: Channel | 'report';
  /** For a report: the reason already picked. */
  reason?: string;
  /** The name typed before the code, used to make the buyer's profile. */
  name: string;
  /** The page they were on, so the contact carries on there. */
  path: string;
}

export function keepPending(p: Pending) {
  tripStore.set(KEY, JSON.stringify(p));
}

/** What is waiting on this page: a contact (Call or WhatsApp) or a report. */
export function readPending(path: string, wanted: 'contact' | 'report' = 'contact'): Pending | null {
  try {
    const raw = tripStore.get(KEY);
    const p = raw ? (JSON.parse(raw) as Pending) : null;
    if (!p || p.path !== path) return null;
    const isContact = p.channel === 'call' || p.channel === 'whatsapp';
    return (wanted === 'contact' ? isContact : p.channel === 'report') ? p : null;
  } catch {
    return null;
  }
}

export const clearPending = () => tripStore.remove(KEY);
