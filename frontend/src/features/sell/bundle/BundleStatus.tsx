import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';

import { Button } from '../../../components/Button';
import { Icon } from '../../../components/Icon';
import { Text } from '../../../components/Text';
import { colors } from '../../../theme/colors';
import { OPERATORS, type Operator } from './operators';

// What happens after Pay: waiting for the PIN on the phone, done, or not approved.
export function BundleStatus({
  kind,
  operator,
  total,
  spaces,
  until,
  onClose,
  onRetry,
}: {
  kind: 'waiting' | 'paid' | 'failed';
  operator: Operator;
  total: string;
  spaces: number;
  until: string;
  onClose: () => void;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const op = OPERATORS.find((o) => o.key === operator) ?? OPERATORS[0];

  if (kind === 'paid') {
    return (
      <View style={styles.box}>
        <View style={styles.tick}>
          <Icon name="check" size={30} color={colors.white} strokeWidth={3} />
        </View>
        <Text size={20} weight={800} align="center" style={styles.title}>
          {t('sell.bundle.done', { slots: spaces })}
        </Text>
        <Text size={14} muted align="center">
          {t('sell.bundle.until', { date: until })}
        </Text>
        <Button label={t('sell.bundle.ok')} height={54} size={16} onPress={onClose} style={styles.button} />
      </View>
    );
  }
  if (kind === 'failed') {
    return (
      <View style={styles.box}>
        <Text size={18} weight={800} align="center" color={colors.danger} style={styles.title}>
          {t('sell.bundle.notApproved')}
        </Text>
        <Button
          label={t('sell.bundle.tryAgain')}
          height={54}
          size={16}
          onPress={onRetry}
          style={styles.button}
        />
      </View>
    );
  }
  return (
    <View style={styles.box}>
      <View style={[styles.logo, { backgroundColor: op.ground }]}>
        <Image source={op.logo} resizeMode="contain" style={styles.logoImage} />
      </View>
      <ActivityIndicator color={colors.primary} style={styles.spinner} />
      <Text size={20} weight={800} align="center" style={styles.title}>
        {t('sell.bundle.checkPhone')}
      </Text>
      <Text size={14} muted align="center" style={styles.help}>
        {t('sell.bundle.checkPhoneHelp', { price: total })}
      </Text>
      <Text size={12} muted align="center" style={styles.help}>
        {t('sell.bundle.canClose')}
      </Text>
      <Button
        label={t('sell.bundle.close')}
        variant="secondary"
        height={54}
        size={16}
        onPress={onClose}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', paddingTop: 6 },
  logo: { width: 116, height: 76, borderRadius: 16, overflow: 'hidden' },
  logoImage: { width: '100%', height: '100%' },
  spinner: { marginTop: 18 },
  tick: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { marginTop: 16 },
  help: { marginTop: 8, lineHeight: 20 },
  button: { marginTop: 22, alignSelf: 'stretch' },
});
