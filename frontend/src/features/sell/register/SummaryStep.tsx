import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { normalizePhone } from '../../../auth/phone';
import { Text } from '../../../components/Text';
import { colors } from '../../../theme/colors';
import { radii } from '../../../theme/tokens';
import type { Draft } from './draft';

// The last question step: what was typed, and what happens next.
export function SummaryStep({ draft, verify }: { draft: Draft; verify: boolean }) {
  const { t } = useTranslation();
  const rows: [string, string][] = [
    [t('sell.wizard.sellingAs'), t(`sell.register.${draft.kind}`)],
    [t(draft.kind === 'farmer' ? 'sell.register.farmName' : 'sell.register.coopName'), draft.display_name],
    [t('sell.register.town'), `${draft.town}, ${t(`region.${draft.region.replace('-', '')}`)}`],
    ...(verify
      ? ([[t('sell.phone'), normalizePhone(draft.phone) ?? draft.phone]] as [string, string][])
      : []),
  ];
  return (
    <>
      <Text accessibilityRole="header" size={22} weight={800} style={styles.title}>
        {t(verify ? 'sell.wizard.verifyTitle' : 'sell.wizard.sendTitle')}
      </Text>
      <Text size={14} muted style={styles.lead}>
        {t(verify ? 'sell.wizard.verifyText' : 'sell.wizard.sendText')}
      </Text>
      <View style={styles.card}>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.row}>
            <Text size={12} muted>
              {label}
            </Text>
            <Text size={15} weight={700}>
              {value}
            </Text>
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 8 },
  lead: { marginBottom: 16, lineHeight: 20 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 18,
    gap: 10,
  },
  row: { gap: 2 },
});
