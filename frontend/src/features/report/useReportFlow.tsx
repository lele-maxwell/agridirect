import { usePathname } from 'expo-router';
import { useState, type ReactNode } from 'react';

import { useAuth } from '../../auth/AuthProvider';
import { clearPending, readPending } from '../contact/pending';
import { ReportSheet } from './ReportSheet';

// The "Report this listing" link calls `start()`; `sheet` goes anywhere in the screen. After the
// sign-in trip the sheet opens again by itself with the reason already picked.
export function useReportFlow(listingId: string) {
  const auth = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const waiting = auth.status === 'signedIn' && !dismissed && readPending(pathname, 'report') !== null;
  const close = () => {
    clearPending();
    setOpen(false);
    setDismissed(true);
  };
  const start = () => {
    setDismissed(false);
    setOpen(true);
  };
  const sheet: ReactNode = <ReportSheet visible={open || waiting} listingId={listingId} onClose={close} />;
  return { start, sheet };
}
