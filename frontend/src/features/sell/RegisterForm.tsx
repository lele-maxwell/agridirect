import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { SelectPill, type SelectOption } from '../../components/SelectPill';
import { Text } from '../../components/Text';
import { useLang } from '../../hooks/useFormat';
import type { ApiRegistration } from '../../api/types';
import { useEditRegistration, useRegister } from '../../hooks/useSeller';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { CoopFields, emptyCoop, toCooperative } from './CoopFields';

type Kind = 'farmer' | 'cooperative';

// Region names as the API knows them (slugs); the text key drops the dash.
const regions = [
  'adamawa',
  'centre',
  'east',
  'far-north',
  'littoral',
  'north',
  'north-west',
  'south',
  'south-west',
  'west',
];

interface RegisterFormProps {
  /** Their answers so far: the form then edits them (waiting or rejected sellers). */
  initial?: Omit<ApiRegistration, 'language'>;
  onCancel?: () => void;
  onSaved?: () => void;
}

// A signed-in person with no profile yet tells us who they sell as. An admin approves it.
// With `initial`, a waiting or rejected seller fixes their answers and goes back to the queue.
export function RegisterForm({ initial, onCancel, onSaved }: RegisterFormProps) {
  const { t } = useTranslation();
  const lang = useLang();
  const create = useRegister();
  const edit = useEditRegistration();
  const register = initial ? edit : create;
  const [kind, setKind] = useState<Kind>(initial?.kind ?? 'farmer');
  const [fullName, setFullName] = useState(initial?.full_name ?? '');
  const [displayName, setDisplayName] = useState(initial?.display_name ?? '');
  const [region, setRegion] = useState(initial?.region ?? 'west');
  const [town, setTown] = useState(initial?.town ?? '');
  const [coop, setCoop] = useState(emptyCoop(initial?.cooperative));
  const [missing, setMissing] = useState(false);

  const options: SelectOption<string>[] = regions.map((r) => ({
    value: r,
    label: t(`region.${r.replace('-', '')}`),
  }));

  const submit = () => {
    const papers = kind === 'cooperative' ? toCooperative(coop) : null;
    const filled =
      [fullName, displayName, town].every((v) => v.trim().length >= 2) && (kind === 'farmer' || papers);
    setMissing(!filled);
    if (!filled) return;
    register.mutate(
      {
        kind,
        full_name: fullName.trim(),
        display_name: displayName.trim(),
        region,
        town: town.trim(),
        language: lang,
        ...(papers ? { cooperative: papers } : null),
      },
      { onSuccess: onSaved },
    );
  };

  return (
    <>
      <Text accessibilityRole="header" size={26} weight={800} style={styles.title}>
        {t(initial ? 'sell.edit.title' : 'sell.register.title')}
      </Text>
      <Text size={15} weight={800} style={styles.question}>
        {t('sell.register.kind')}
      </Text>
      {(['farmer', 'cooperative'] as const).map((k) => (
        <Pressable
          key={k}
          accessibilityRole="radio"
          accessibilityState={{ selected: kind === k }}
          onPress={() => setKind(k)}
          style={[styles.kind, kind === k && styles.kindOn]}
        >
          <Text size={16} weight={700}>
            {t(`sell.register.${k}`)}
          </Text>
          <Text size={13} muted style={styles.kindText}>
            {t(`sell.register.${k}Text`)}
          </Text>
        </Pressable>
      ))}
      <View style={styles.fields}>
        <Field
          label={t(kind === 'farmer' ? 'sell.register.yourName' : 'sell.register.contactPerson')}
          value={fullName}
          onChangeText={setFullName}
          autoComplete="name"
          maxLength={80}
        />
        <Field
          label={t(kind === 'farmer' ? 'sell.register.farmName' : 'sell.register.coopName')}
          hint={t('sell.register.shopHint')}
          value={displayName}
          onChangeText={setDisplayName}
          maxLength={80}
        />
        <View style={styles.region}>
          <Text size={13} weight={700} style={styles.regionLabel}>
            {t('sell.register.region')}
          </Text>
          <SelectPill
            label={t('sell.register.region')}
            value={region}
            options={options}
            onChange={setRegion}
          />
        </View>
        <Field label={t('sell.register.town')} value={town} onChangeText={setTown} maxLength={80} />
        {kind === 'cooperative' ? <CoopFields value={coop} onChange={setCoop} /> : null}
      </View>
      {missing ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t('sell.register.missing')}
        </Text>
      ) : null}
      {register.isError ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t('sell.register.failed')}
        </Text>
      ) : null}
      <Button
        label={t(initial ? 'sell.edit.submit' : 'sell.register.submit')}
        disabled={register.isPending}
        onPress={submit}
      />
      {onCancel ? (
        <Button label={t('sell.edit.cancel')} variant="secondary" style={styles.cancel} onPress={onCancel} />
      ) : null}
      <Text size={12} muted style={styles.note}>
        {t('sell.register.note')}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 16 },
  question: { marginBottom: 10 },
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
  fields: { marginTop: 14 },
  region: { marginBottom: 16, alignItems: 'flex-start' },
  regionLabel: { marginBottom: 6 },
  error: { color: colors.danger, marginBottom: 12 },
  cancel: { marginTop: 10 },
  note: { marginTop: 16, textAlign: 'center', lineHeight: 18 },
});
