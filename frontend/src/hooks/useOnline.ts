import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
  const target = globalThis as unknown as EventTarget | undefined;
  target?.addEventListener?.('online', onChange);
  target?.addEventListener?.('offline', onChange);
  return () => {
    target?.removeEventListener?.('online', onChange);
    target?.removeEventListener?.('offline', onChange);
  };
}

const snapshot = () => globalThis.navigator?.onLine ?? true;

// True while the device has a network connection (the Wi-Fi icon and the offline banner use it).
export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => true);
}
