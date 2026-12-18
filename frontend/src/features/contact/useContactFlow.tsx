import { usePathname } from 'expo-router';
import { useState, type ReactNode } from 'react';

import { useAuth } from '../../auth/AuthProvider';
import type { ContactTarget } from '../../hooks/useContact';
import { ContactSheet } from './ContactSheet';
import type { Channel } from './links';
import { clearPending, readPending } from './pending';

// Call and WhatsApp buttons call `start(channel)`; `sheet` goes anywhere in the screen.
// After the sign-in trip the sheet opens again by itself on the same contact.
export function useContactFlow(target: ContactTarget, subject: string) {
  const auth = useAuth();
  const pathname = usePathname();
  const [picked, setPicked] = useState<Channel | null>(null);
  const [, redraw] = useState(0);
  // Back from the code, the contact the buyer started is still waiting (kept for this tab).
  const waiting = auth.status === 'signedIn' ? readPending(pathname) : null;
  const waitingChannel = waiting && waiting.channel !== 'report' ? waiting.channel : null;
  const channel = picked ?? waitingChannel;
  const close = () => {
    clearPending();
    setPicked(null);
    redraw((n) => n + 1);
  };

  const sheet: ReactNode = (
    <ContactSheet channel={channel} subject={subject} target={target} onClose={close} />
  );
  return { start: setPicked, sheet };
}
