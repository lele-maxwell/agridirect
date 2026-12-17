import { useSegments } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useOnline } from '../../hooks/useOnline';
import { useAppUpdate } from '../../pwa/useAppUpdate';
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

// "A new version is ready": shown when the service worker has downloaded an update.
function UpdateNote({ onUpdate }: { onUpdate: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.update}>
      <Text size={12} color={colors.white}>
        {t('pwa.updateReady')}
      </Text>
      <Pressable accessibilityRole="button" onPress={onUpdate} style={styles.updateButton}>
        <Text size={12} weight={800} color={colors.white}>
          {t('pwa.update')}
        </Text>
      </Pressable>
    </View>
  );
}

// The frame of every page: top bar (web) or app bar (phone), offline banner, page, bottom tabs (phone).
export function AppShell({ children }: { children: ReactNode }) {
  const { isPhone, zoom } = useBreakpoint();
  const online = useOnline();
  const update = useAppUpdate();
  const segment = (useSegments() as string[])[1];
  const showTabs =
    isPhone && (segment === undefined || (topLevelSegments as readonly string[]).includes(segment));
  // The prototype scales the whole app with CSS zoom (0.92 phone, 1.12 wide). Only the web has it.
  const scaled = (Platform.OS === 'web' ? { zoom } : null) as ViewStyle | null;

  return (
    <ToastProvider>
      <View style={[styles.app, scaled]}>
        {isPhone ? <PhoneBar /> : <WebHeader />}
        {update.ready ? <UpdateNote onUpdate={update.apply} /> : null}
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
  update: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: colors.primary,
  },
  updateButton: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.6)',
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 12,
  },
  offline: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: colors.textSecondary,
  },
});
