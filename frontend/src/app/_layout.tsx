import { useFonts } from 'expo-font';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';

import '../i18n';
import { fontFiles } from '../theme/fonts';

// The root of the app: loads the Inter fonts, then shows the page.
export default function RootLayout() {
  const [loaded] = useFonts(fontFiles);
  // On the web the page draws at once and swaps to Inter when it arrives (works on slow networks).
  if (!loaded && Platform.OS !== 'web') return null;
  return (
    <>
      <StatusBar style="dark" />
      <Slot />
    </>
  );
}
