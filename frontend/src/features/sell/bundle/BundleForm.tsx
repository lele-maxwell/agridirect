import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiBundleOffer } from '../../../api/types';
import { Button } from '../../../components/Button';
import { Field } from '../../../components/Field';
import { Text } from '../../../components/Text';
import { colors } from '../../../theme/colors';
import { money } from './format';
import { OperatorCards } from './OperatorCards';
import type { Operator } from './operators';
import { SpaceStepper } from './SpaceStepper';

// The offer: how much space, which operator, which number, what it costs. One screen, top to bottom.
export function BundleForm({
  offer,
  lang,
  spaces,
  onSpaces,
  operator,
  onOperator,
  phone,
  onPhone,
  problem,
  busy,
  onPay,
}: {
  offer: ApiBundleOffer;
  lang: string;
  spaces: number;
  onSpaces: (n: number) => void;
  operator: Operator;
  onOperator: (o: Operator) => void;
  phone: string;
  onPhone: (v: string) => void;
  problem: string | null;
  busy: boolean;
  onPay: () => void;
}) {
  const { t } = useTranslation();
  const total = (spaces / offer.slots) * offer.price;
  return (
    <View>
      <Text size={14} muted style={styles.lead}>
        {t('sell.bundle.subtitle', { days: offer.days })}
      </Text>

      <Text size={13} weight={800} style={styles.section}>
        {t('sell.bundle.howMuch')}
      </Text>
      <SpaceStepper spaces={spaces} step={offer.slots} maxUnits={offer.max_units} onChange={onSpaces} />

      <Text size={13} weight={800} style={styles.section}>
        {t('sell.bundle.operator')}
      </Text>
      <OperatorCards value={operator} onChange={onOperator} />

      <View style={styles.field}>
        <Field
          label={t('sell.bundle.phone')}
          hint={t('sell.bundle.phoneHint')}
          keyboardType="numeric"
          placeholder="6 70 00 00 00"
          value={phone}
          onChangeText={onPhone}
          maxLength={18}
        />
      </View>

      <View style={styles.summary}>
        <View style={styles.line}>
          <Text size={14} muted>
            {t('sell.bundle.summary', { count: spaces, days: offer.days })}
          </Text>
        </View>
        <View style={styles.line}>
          <Text size={15} weight={800}>
            {t('sell.bundle.total')}
          </Text>
          <Text size={24} weight={800}>
            {money(total, lang)}
          </Text>
        </View>
        <Text size={12} muted>
          {t('sell.bundle.exact')}
        </Text>
      </View>

      {problem ? (
        <Text size={13} weight={700} color={colors.danger} style={styles.problem} accessibilityRole="alert">
          {t(`sell.bundle.problem_${problem}`)}
        </Text>
      ) : null}
      <Button
        label={t('sell.bundle.pay', { price: money(total, lang) })}
        height={54}
        size={16}
        disabled={busy}
        onPress={onPay}
        style={styles.pay}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  lead: { marginBottom: 18, lineHeight: 20 },
  section: { marginTop: 4, marginBottom: 10, letterSpacing: 0.2 },
  field: { marginTop: 18 },
  summary: { backgroundColor: colors.softFill, borderRadius: 16, padding: 14, gap: 6 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  problem: { marginTop: 12 },
  pay: { marginTop: 16 },
});
