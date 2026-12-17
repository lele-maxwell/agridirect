import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Text } from '../../components/Text';
import { deviceStore } from '../../auth/storage';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

const CARDS = ['list', 'contact', 'fresh'] as const;
const seenKey = (userId: string) => `agridirect.welcome.${userId}`;

/** True until this seller has seen or skipped the welcome on this device. */
export const needsWelcome = (userId: string) => deviceStore.get(seenKey(userId)) === null;

// Three short cards the first time an approved seller opens the Sell tab. Skip is always there.
export function Welcome({ userId, onDone }: { userId: string; onDone: () => void }) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const last = step === CARDS.length - 1;
  const finish = () => {
    deviceStore.set(seenKey(userId), '1');
    onDone();
  };
  return (
    <View style={styles.box}>
      <Text size={13} weight={700} style={styles.approved}>
        {t('sell.welcome.approved')}
      </Text>
      <Text accessibilityRole="header" size={24} weight={800} style={styles.title}>
        {t(`sell.welcome.${CARDS[step]}.title`)}
      </Text>
      <Text size={15} style={styles.text}>
        {t(`sell.welcome.${CARDS[step]}.text`)}
      </Text>
      <Text size={12} muted style={styles.count}>
        {t('sell.welcome.step', { n: step + 1, total: CARDS.length })}
      </Text>
      <Button
        label={t(last ? 'sell.welcome.start' : 'sell.welcome.next')}
        onPress={last ? finish : () => setStep(step + 1)}
      />
      {last ? null : (
        <Button label={t('sell.welcome.skip')} variant="secondary" style={styles.skip} onPress={finish} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    padding: 20,
  },
  approved: { color: colors.primaryLightText, marginBottom: 14 },
  title: { marginBottom: 10 },
  text: { lineHeight: 22, marginBottom: 14 },
  count: { marginBottom: 14 },
  skip: { marginTop: 10 },
});
