import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';

import { AuthProvider } from '../auth/AuthProvider';
import '../i18n';
import { persistQueries, restoreQueries } from '../pwa/persist';
import { fontFiles } from '../theme/fonts';

// Fetched lists are kept for a minute and shown again at once; a failed request is tried once more.
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
});

restoreQueries(queryClient);
persistQueries(queryClient);

// The root of the app: loads the Inter fonts, then shows the page.
export default function RootLayout() {
  const [loaded] = useFonts(fontFiles);
  // On the web the page draws at once and swaps to Inter when it arrives (works on slow networks).
  if (!loaded && Platform.OS !== 'web') return null;
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <AuthProvider>
        <Slot />
      </AuthProvider>
    </QueryClientProvider>
  );
}
