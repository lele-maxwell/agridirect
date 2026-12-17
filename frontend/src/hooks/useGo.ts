import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { useLang } from './useFormat';

// Go to a page of the app. Public pages carry the language in the address (/en/produce, /fr/produce).
export function useGo() {
  const router = useRouter();
  const lang = useLang();
  return useCallback(
    (path: string) => {
      router.push((path === '/' ? `/${lang}` : `/${lang}${path}`) as never);
    },
    [router, lang],
  );
}

export function useGoBack(fallback = '/') {
  const router = useRouter();
  const go = useGo();
  return useCallback(() => {
    if (router.canGoBack()) router.back();
    else go(fallback);
  }, [router, go, fallback]);
}
