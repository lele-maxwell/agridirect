import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiPack } from '../../api/types';
import { Field } from '../../components/Field';
import { Text } from '../../components/Text';
import { colors } from '../../theme/colors';
import { packsProblem, savingOf } from '../sell/bundle/packs';

export type TypedPack = Record<keyof ApiPack, string>;

export const toPacks = (typed: TypedPack[]): ApiPack[] =>
  typed.map((p) => ({ slots: parseInt(p.slots, 10), price: parseInt(p.price, 10) }));

// The bundle packs: listings and price of each, with the saving sellers will see while it is typed.
export function PacksEditor({
  packs,
  onChange,
}: {
  packs: TypedPack[];
  onChange: (packs: TypedPack[]) => void;
}) {
  const { t } = useTranslation();
  const numbers = toPacks(packs);
  const good = packsProblem(numbers) === null;
  const set = (i: number, key: keyof ApiPack, v: string) =>
    onChange(packs.map((p, j) => (i === j ? { ...p, [key]: v.replace(/[^0-9]/g, '') } : p)));

  return (
    <View>
      <Text size={15} weight={800}>
        {t('admin.rules.packs')}
      </Text>
      <Text size={13} muted style={styles.help}>
        {t('admin.rules.packsHelp')}
      </Text>
      {packs.map((p, i) => {
        const name = t(`sell.bundle.pack_${i + 1}`);
        const saving = good ? savingOf(numbers[i], numbers) : 0;
        return (
          <View key={i} style={styles.pack}>
            <View style={styles.title}>
              <Text size={14} weight={700}>
                {name}
              </Text>
              {saving > 0 ? (
                <Text size={13} weight={700} color={colors.primaryLightText}>
                  {t('sell.bundle.save', { percent: saving })}
                </Text>
              ) : null}
            </View>
            <View style={styles.boxes}>
              <View style={styles.box}>
                <Field
                  label={t('admin.rules.packSlots')}
                  keyboardType="numeric"
                  value={p.slots}
                  onChangeText={(v) => set(i, 'slots', v)}
                  maxLength={3}
                />
              </View>
              <View style={styles.box}>
                <Field
                  label={t('admin.rules.packPrice')}
                  keyboardType="numeric"
                  value={p.price}
                  onChangeText={(v) => set(i, 'price', v)}
                  maxLength={7}
                />
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  help: { marginTop: 6, lineHeight: 19 },
  pack: { marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.divider },
  title: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  boxes: { flexDirection: 'row', gap: 12 },
  box: { flex: 1, minWidth: 0 },
});
