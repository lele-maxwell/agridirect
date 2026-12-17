import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { colors } from '../theme/colors';
import { radii, shadows } from '../theme/tokens';
import { useBreakpoint } from '../theme/useBreakpoint';
import { Icon } from './Icon';
import { Text } from './Text';

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

// Bottom sheet with a handle on phones; centred dialog with a close button from 760 px.
export function Sheet({ visible, onClose, title, children }: SheetProps) {
  const { t } = useTranslation();
  const { isWeb } = useBreakpoint();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, isWeb ? styles.overlayWeb : styles.overlayPhone]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={[styles.box, isWeb ? styles.boxWeb : styles.boxPhone]}>
          {isWeb ? null : <View style={styles.handle} />}
          {isWeb ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="×"
              onPress={onClose}
              style={styles.close}
            >
              <Icon name="x" size={16} />
            </Pressable>
          ) : null}
          {title ? (
            <Text size={18} weight={800} style={styles.title}>
              {title}
            </Text>
          ) : null}
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(20,38,28,.45)' },
  overlayPhone: { justifyContent: 'flex-end' },
  overlayWeb: { justifyContent: 'center', alignItems: 'center', padding: 24 },
  box: { backgroundColor: colors.white },
  boxPhone: {
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    paddingHorizontal: 18,
    paddingBottom: 22,
    paddingTop: 10,
  },
  boxWeb: {
    width: '100%',
    maxWidth: 460,
    borderRadius: radii.sheet,
    paddingTop: 26,
    paddingHorizontal: 28,
    paddingBottom: 28,
    boxShadow: shadows.dialog,
  } as object,
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 4,
    backgroundColor: colors.inputBorder,
    marginBottom: 12,
  },
  close: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.softFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { marginBottom: 10 },
});
