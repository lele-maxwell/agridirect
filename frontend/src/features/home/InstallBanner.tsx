import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Sheet } from '../../components/Sheet';
import { Text } from '../../components/Text';
import { useToast } from '../../components/Toast';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

// "Add AgriDirect to your home screen": hidden once installed or dismissed.
export function InstallBanner() {
  const { t } = useTranslation();
  const toast = useToast();
  const { visible, dismiss, install } = useInstallPrompt();
  const [open, setOpen] = useState(false);

  const confirm = async () => {
    const shown = await install();
    if (shown) setOpen(false);
    else toast(t('install.unavailable'));
  };

  if (!visible) return null;
  return (
    <>
      <Card style={styles.banner}>
        <View style={styles.text}>
          <Text size={14} weight={700}>
            {t('install.title')}
          </Text>
          <Text size={12} muted style={styles.sub}>
            {t('install.text')}
          </Text>
        </View>
        <Button label={t('install.button')} variant="smallPrimary" onPress={() => setOpen(true)} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('install.dismiss')}
          onPress={dismiss}
          style={styles.close}
        >
          <Text size={20} color={colors.muted} style={styles.x}>
            ×
          </Text>
        </Pressable>
      </Card>
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Text size={20} weight={800} style={styles.title}>
          {t('install.sheetTitle')}
        </Text>
        <Text size={14} color={colors.textSecondary} line={1.5} style={styles.lead}>
          {t('install.sheetText')}
        </Text>
        <View style={styles.steps}>
          <Text size={13} color={colors.textSecondary} line={1.7}>
            {t('install.step1a')}{' '}
            <Text size={13} weight={700} color={colors.textSecondary}>
              {t('install.step1b')}
            </Text>{' '}
            {t('install.step1c')}
            {'\n'}
            {t('install.step2')}
            {'\n'}
            {t('install.step3')}
          </Text>
        </View>
        <Button label={t('install.button')} onPress={confirm} style={styles.go} />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingLeft: 16,
    paddingRight: 10,
  },
  text: { flex: 1, minWidth: 0 },
  sub: { marginTop: 2 },
  close: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  x: { lineHeight: 20 },
  title: { marginBottom: 6 },
  lead: { marginBottom: 12 },
  steps: {
    backgroundColor: colors.background,
    borderRadius: radii.input,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  go: { marginTop: 14 },
});
