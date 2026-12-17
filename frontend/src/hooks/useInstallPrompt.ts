import { useCallback, useEffect, useRef, useState } from 'react';

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
}

const DISMISS_KEY = 'agridirect.installDismissed';

function isInstalled(): boolean {
  try {
    return !!globalThis.matchMedia?.('(display-mode: standalone)').matches;
  } catch {
    return false;
  }
}

// "Add to home screen": keeps the browser's install prompt until the buyer taps Install.
export function useInstallPrompt() {
  const event = useRef<InstallEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return globalThis.localStorage?.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [installed, setInstalled] = useState(isInstalled());

  useEffect(() => {
    const target = globalThis as unknown as EventTarget | undefined;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      event.current = e as InstallEvent;
    };
    const onInstalled = () => setInstalled(true);
    target?.addEventListener?.('beforeinstallprompt', onPrompt);
    target?.addEventListener?.('appinstalled', onInstalled);
    return () => {
      target?.removeEventListener?.('beforeinstallprompt', onPrompt);
      target?.removeEventListener?.('appinstalled', onInstalled);
    };
  }, []);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      globalThis.localStorage?.setItem(DISMISS_KEY, '1');
    } catch {
      // the banner just comes back next visit
    }
  }, []);

  // Returns false when the browser has no prompt to show (then the steps are shown instead).
  const install = useCallback(async () => {
    const e = event.current;
    if (!e) return false;
    await e.prompt();
    event.current = null;
    return true;
  }, []);

  return { visible: !dismissed && !installed, dismiss, install };
}
