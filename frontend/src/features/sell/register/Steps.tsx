import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Field } from '../../../components/Field';
import { SelectPill, type SelectOption } from '../../../components/SelectPill';
import { Text } from '../../../components/Text';
import { colors } from '../../../theme/colors';
import { radii } from '../../../theme/tokens';
import { CoopFields } from '../CoopFields';
import type { Draft, Kind } from './draft';
import { regions } from './regions';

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
          <Text size={16} weight={700}>
            {t(`sell.register.${k}`)}
          </Text>
          <Text size={13} muted style={styles.kindText}>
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
  const options: SelectOption<string>[] = regions.map((r) => ({
    value: r,
    label: t(`region.${r.replace('-', '')}`),
  }));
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
    padding: 14,
    marginBottom: 10,
  },
  kindOn: { borderColor: colors.primary },
  kindText: { marginTop: 4, lineHeight: 18 },
  region: { marginBottom: 16, alignItems: 'flex-start' },
  regionLabel: { marginBottom: 6 },
});
