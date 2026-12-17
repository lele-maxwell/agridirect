import { useSegments } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';

import { useOnline } from '../../hooks/useOnline';
import { colors } from '../../theme/colors';
import { useBreakpoint } from '../../theme/useBreakpoint';
import { Text } from '../Text';
import { ToastProvider } from '../Toast';
import { BottomTabs } from './BottomTabs';
import { topLevelSegments } from './nav';
import { PhoneBar, WebHeader } from './TopBars';

function OfflineBanner() {
  const { t } = useTranslation();
  return (
    <View accessibilityRole="alert" style={styles.offline}>
      <Text size={12} color={colors.white}>
        {t('offline.banner')}
      </Text>
    </View>
  );
}

// The frame of every page: top bar (web) or app bar (phone), offline banner, page, bottom tabs (phone).
export function AppShell({ children }: { children: ReactNode }) {
  const { isPhone, zoom } = useBreakpoint();
  const online = useOnline();
  const segment = (useSegments() as string[])[1];
  const showTabs =
    isPhone && (segment === undefined || (topLevelSegments as readonly string[]).includes(segment));
  // The prototype scales the whole app with CSS zoom (0.92 phone, 1.12 wide). Only the web has it.
  const scaled = (Platform.OS === 'web' ? { zoom } : null) as ViewStyle | null;

  return (
    <ToastProvider>
      <View style={[styles.app, scaled]}>
        {isPhone ? <PhoneBar /> : <WebHeader />}
        {online ? null : <OfflineBanner />}
        <View style={styles.page}>{children}</View>
        {showTabs ? <BottomTabs /> : null}
      </View>
    </ToastProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.background },
  page: { flex: 1, minHeight: 0 },
  offline: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: colors.textSecondary,
  },
});
