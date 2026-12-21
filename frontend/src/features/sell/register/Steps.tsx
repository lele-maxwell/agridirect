import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Field } from '../../../components/Field';
import { Icon } from '../../../components/Icon';
import { SelectPill, type SelectOption } from '../../../components/SelectPill';
import { Text } from '../../../components/Text';
import { useCatalog } from '../../../hooks/useCatalog';
import { colors } from '../../../theme/colors';
import { radii } from '../../../theme/tokens';
import { CoopFields } from '../CoopFields';
import type { Draft, Kind } from './draft';

interface StepProps {
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
}

const title = (key: string) => (
  <Text accessibilityRole="header" size={22} weight={800} style={styles.title}>
    {key}
  </Text>
);

// Step 1: who is selling.
export function KindStep({ draft, onChange }: StepProps) {
  const { t } = useTranslation();
  return (
    <>
      {title(t('sell.register.kind'))}
      {(['farmer', 'cooperative'] as Kind[]).map((k) => (
        <Pressable
          key={k}
          accessibilityRole="radio"
          accessibilityState={{ selected: draft.kind === k }}
          onPress={() => onChange({ kind: k })}
          style={[styles.kind, draft.kind === k && styles.kindOn]}
        >
          <View style={styles.kindHead}>
            <Text size={18} weight={800} color={draft.kind === k ? colors.primary : colors.text}>
              {t(`sell.register.${k}`)}
            </Text>
            <View style={[styles.dot, draft.kind === k && styles.dotOn]}>
              {draft.kind === k ? <Icon name="check" size={14} color={colors.white} strokeWidth={3} /> : null}
            </View>
          </View>
          <Text size={15} style={styles.kindText}>
            {t(`sell.register.${k}Text`)}
          </Text>
        </Pressable>
      ))}
    </>
  );
}

// Step 2: names, and the phone when it is not verified yet.
export function AboutStep({ draft, onChange, signedIn }: StepProps & { signedIn: boolean }) {
  const { t } = useTranslation();
  const farmer = draft.kind === 'farmer';
  return (
    <>
      {title(t(farmer ? 'sell.wizard.aboutYou' : 'sell.wizard.aboutCoop'))}
      <Field
        label={t(farmer ? 'sell.register.yourName' : 'sell.register.contactPerson')}
        value={draft.full_name}
        onChangeText={(v) => onChange({ full_name: v })}
        autoComplete="name"
        maxLength={80}
      />
      <Field
        label={t(farmer ? 'sell.register.farmName' : 'sell.register.coopName')}
        hint={t('sell.register.shopHint')}
        value={draft.display_name}
        onChangeText={(v) => onChange({ display_name: v })}
        maxLength={80}
      />
      {signedIn ? null : (
        <Field
          label={t('sell.phone')}
          hint={t('sell.wizard.phoneHint')}
          value={draft.phone}
          onChangeText={(v) => onChange({ phone: v })}
          keyboardType="phone-pad"
          autoComplete="tel"
          placeholder="+237 6XX XXX XXX"
          maxLength={20}
        />
      )}
    </>
  );
}

// Step 3: where.
export function WhereStep({ draft, onChange }: StepProps) {
  const { t } = useTranslation();
  const catalog = useCatalog();
  const options: SelectOption<string>[] = catalog.regions.map((r) => ({ value: r.slug, label: r.label }));
  return (
    <>
      {title(t('sell.wizard.where'))}
      <View style={styles.region}>
        <Text size={13} weight={700} style={styles.regionLabel}>
          {t('sell.register.region')}
        </Text>
        <SelectPill
          label={t('sell.register.region')}
          value={draft.region}
          options={options}
          onChange={(v) => onChange({ region: v })}
        />
      </View>
      <Field
        label={t('sell.register.town')}
        value={draft.town}
        onChangeText={(v) => onChange({ town: v })}
        maxLength={80}
      />
    </>
  );
}

// Step 4 (cooperative): the papers.
export function PapersStep({ draft, onChange }: StepProps) {
  return <CoopFields value={draft.coop} onChange={(coop) => onChange({ coop })} />;
}

const styles = StyleSheet.create({
  title: { marginBottom: 16 },
  kind: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    paddingVertical: 24,
    paddingHorizontal: 20,
    minHeight: 110,
    justifyContent: 'center',
    marginBottom: 14,
  },
  kindOn: { backgroundColor: colors.primaryLight, borderColor: colors.primary, borderWidth: 2 },
  kindHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  kindText: { marginTop: 8, lineHeight: 21, color: colors.textSecondary },
  region: { marginBottom: 16, alignItems: 'flex-start' },
  regionLabel: { marginBottom: 6 },
});
