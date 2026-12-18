import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Text } from '../../../components/Text';
import { colors } from '../../../theme/colors';

// "Step 2 of 5" and a thin bar, as in the prototype.
export function StepBar({ n, total }: { n: number; total: number }) {
  const { t } = useTranslation();
  return (
    <View accessibilityLabel={t('sell.wizard.step', { n, total })}>
      <Text size={13} weight={700} muted style={styles.label}>
        {t('sell.wizard.step', { n, total })}
      </Text>
      <View style={styles.bar}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.part, i < n && styles.done]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 8 },
  bar: { flexDirection: 'row', gap: 4, marginBottom: 22 },
  part: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.divider },
  done: { backgroundColor: colors.primary },
});
