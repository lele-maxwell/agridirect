import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useToast } from '../../components/Toast';
import { type Rules, useRules, useSaveRules } from '../../hooks/useRules';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { packsProblem } from '../sell/bundle/packs';
import { AdminPage } from './AdminPage';
import { PacksEditor, toPacks, type TypedPack } from './PacksEditor';

// Each number: its name in the texts, its allowed range (the server checks the same) and its box width.
type NumberKey = Exclude<keyof Rules, 'packs'>;
const FIELDS: { key: NumberKey; text: string; range: readonly [number, number]; digits: number }[] = [
  { key: 'free_listings', text: 'free', range: [1, 100], digits: 3 },
  { key: 'reminder_days', text: 'days', range: [3, 60], digits: 2 },
  { key: 'bundle_days', text: 'bundleDays', range: [1, 365], digits: 3 },
];

// More > Platform rules: the numbers the team can change without a release.
export function RulesScreen() {
  const { t } = useTranslation();
  const toast = useToast();
  const rules = useRules(true);
  const save = useSaveRules();
  // What the person typed; a number not touched shows the saved one.
  const [typed, setTyped] = useState<Partial<Record<NumberKey, string>>>({});
  const [typedPacks, setTypedPacks] = useState<TypedPack[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const packs =
    typedPacks ?? (rules.data?.packs ?? []).map((p) => ({ slots: String(p.slots), price: String(p.price) }));
  const value = (key: NumberKey) => typed[key] ?? String(rules.data?.[key] ?? '');

  const send = () => {
    for (const f of FIELDS) {
      const v = value(f.key);
      if (!/^\d+$/.test(v) || Number(v) < f.range[0] || Number(v) > f.range[1]) {
        return setProblem(f.key);
      }
    }
    const wrong = packsProblem(toPacks(packs));
    if (wrong) return setProblem(`packs_${wrong}`);
    setProblem(null);
    const numbers = Object.fromEntries(FIELDS.map((f) => [f.key, Number(value(f.key))]));
    save.mutate({ ...numbers, packs: toPacks(packs) } as Rules, {
      onSuccess: () => {
        setTyped({});
        setTypedPacks(null);
        toast(t('admin.rules.saved'));
      },
      onError: () => setProblem('failed'),
    });
  };

  const bad = FIELDS.find((f) => f.key === problem);

  return (
    <AdminPage title={t('admin.more.rules')} lead={t('admin.rules.lead')}>
      <View style={styles.column}>
        {rules.isPending ? <StateNotice kind="loading" /> : null}
        {rules.isError ? <StateNotice kind="error" onRetry={() => void rules.refetch()} /> : null}
        {rules.data ? (
          <View style={styles.card}>
            {FIELDS.map((f, i) => (
              <View key={f.key} style={i > 0 && styles.gap}>
                <Field
                  label={t(`admin.rules.${f.text}`)}
                  keyboardType="numeric"
                  value={value(f.key)}
                  onChangeText={(v) => setTyped({ ...typed, [f.key]: v.replace(/[^0-9]/g, '') })}
                  maxLength={f.digits}
                />
                <Text size={13} muted style={styles.help}>
                  {t(`admin.rules.${f.text}Help`, {
                    min: f.range[0],
                    max: f.range[1],
                    hide: (Number(value('reminder_days')) || 0) + 7,
                  })}
                </Text>
              </View>
            ))}
            <View style={styles.gap}>
              <PacksEditor packs={packs} onChange={setTypedPacks} />
            </View>
            {problem ? (
              <Text
                size={13}
                weight={700}
                color={colors.danger}
                style={styles.problem}
                accessibilityRole="alert"
              >
                {bad
                  ? t('admin.rules.problem_range', {
                      field: t(`admin.rules.${bad.text}`),
                      min: bad.range[0],
                      max: bad.range[1],
                    })
                  : t(`admin.rules.problem_${problem}`)}
              </Text>
            ) : null}
            <View style={styles.save}>
              <Button
                label={t('admin.rules.save')}
                variant="primary"
                disabled={save.isPending}
                onPress={send}
              />
            </View>
          </View>
        ) : null}
        <Text size={12} muted style={styles.note}>
          {t('admin.rules.note')}
        </Text>
      </View>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  help: { marginTop: 6, lineHeight: 19 },
  gap: { marginTop: 18 },
  problem: { marginTop: 12 },
  save: { marginTop: 16, alignItems: 'flex-start' },
  note: { marginTop: 14, lineHeight: 18 },
});
