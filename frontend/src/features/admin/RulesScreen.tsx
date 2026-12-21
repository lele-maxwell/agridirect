import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useToast } from '../../components/Toast';
import { useRules, useSaveRules } from '../../hooks/useRules';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { AdminPage } from './AdminPage';

const FREE = [1, 100] as const;
const DAYS = [3, 60] as const;

// More > Platform rules: the two numbers the team can change without a release.
export function RulesScreen() {
  const { t } = useTranslation();
  const toast = useToast();
  const rules = useRules(true);
  const save = useSaveRules();
  const [free, setFree] = useState<string | null>(null);
  const [days, setDays] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const freeValue = free ?? String(rules.data?.free_listings ?? '');
  const daysValue = days ?? String(rules.data?.reminder_days ?? '');
  const inRange = (v: string, [lo, hi]: readonly [number, number]) =>
    /^\d+$/.test(v) && Number(v) >= lo && Number(v) <= hi;

  const send = () => {
    if (!inRange(freeValue, FREE)) return setProblem('free');
    if (!inRange(daysValue, DAYS)) return setProblem('days');
    setProblem(null);
    save.mutate(
      { free_listings: Number(freeValue), reminder_days: Number(daysValue) },
      {
        onSuccess: () => {
          setFree(null);
          setDays(null);
          toast(t('admin.rules.saved'));
        },
        onError: () => setProblem('failed'),
      },
    );
  };

  return (
    <AdminPage title={t('admin.more.rules')} lead={t('admin.rules.lead')}>
      <View style={styles.column}>
        {rules.isPending ? <StateNotice kind="loading" /> : null}
        {rules.isError ? <StateNotice kind="error" onRetry={() => void rules.refetch()} /> : null}
        {rules.data ? (
          <View style={styles.card}>
            <Field
              label={t('admin.rules.free')}
              keyboardType="numeric"
              value={freeValue}
              onChangeText={(v) => setFree(v.replace(/[^0-9]/g, ''))}
              maxLength={3}
            />
            <Text size={13} muted style={styles.help}>
              {t('admin.rules.freeHelp', { min: FREE[0], max: FREE[1] })}
            </Text>
            <View style={styles.gap} />
            <Field
              label={t('admin.rules.days')}
              keyboardType="numeric"
              value={daysValue}
              onChangeText={(v) => setDays(v.replace(/[^0-9]/g, ''))}
              maxLength={2}
            />
            <Text size={13} muted style={styles.help}>
              {t('admin.rules.daysHelp', { min: DAYS[0], max: DAYS[1], hide: (Number(daysValue) || 0) + 7 })}
            </Text>
            {problem ? (
              <Text
                size={13}
                weight={700}
                color={colors.danger}
                style={styles.problem}
                accessibilityRole="alert"
              >
                {t(`admin.rules.problem_${problem}`, {
                  minFree: FREE[0],
                  maxFree: FREE[1],
                  minDays: DAYS[0],
                  maxDays: DAYS[1],
                })}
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
  gap: { height: 18 },
  problem: { marginTop: 12 },
  save: { marginTop: 16, alignItems: 'flex-start' },
  note: { marginTop: 14, lineHeight: 18 },
});
