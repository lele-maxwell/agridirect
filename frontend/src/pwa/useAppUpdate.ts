// Registers the service worker (production web build only) and tells the page when a new version
// of the app has been downloaded and is waiting. Nothing changes until the person taps Update.
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

const supported = Platform.OS === 'web' && typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

export function useAppUpdate(): { ready: boolean; apply: () => void } {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    // The development servers have no worker file to register.
    if (!supported || __DEV__) return;
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        const check = () => {
          // A waiting worker next to a running one is an update (the first install is not).
          if (registration.waiting && navigator.serviceWorker.controller) {
            setWaiting(registration.waiting);
          }
        };
        check();
        registration.addEventListener('updatefound', () => {
          const next = registration.installing;
          next?.addEventListener('statechange', () => {
            if (next.state === 'installed') check();
          });
        });
      })
      .catch(() => {
        // No worker: the app still works, just not offline.
      });
  }, []);

  const apply = useCallback(() => {
    if (!waiting) return;
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), {
      once: true,
    });
    waiting.postMessage({ type: 'SKIP_WAITING' });
  }, [waiting]);

  return { ready: waiting !== null, apply };
}
