import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import type { ApiPack } from '../../../api/types';
import { Text } from '../../../components/Text';
import { colors } from '../../../theme/colors';
import { money } from './format';
import { eachPrice, savingOf } from './packs';

// The packs, one big row each: how many listings, the price, and what is saved against the smallest pack.
export function PackPicker({
  packs,
  chosen,
  lang,
  onChange,
}: {
  packs: ApiPack[];
  chosen: number;
  lang: string;
  onChange: (index: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t('sell.bundle.choose')} style={styles.list}>
      {packs.map((pack, i) => {
        const on = i === chosen;
        const saving = savingOf(pack, packs);
        return (
          <Pressable
            key={i}
            accessibilityRole="radio"
            accessibilityLabel={`${t('sell.bundle.packListings', { count: pack.slots })}, ${money(pack.price, lang)}`}
            aria-checked={on}
            onPress={() => onChange(i)}
            style={[styles.row, on && styles.on]}
          >
            <View style={[styles.dot, on && styles.dotOn]} />
            <View style={styles.what}>
              <Text size={15} weight={800}>
                {t('sell.bundle.packListings', { count: pack.slots })}
              </Text>
              <Text size={12} muted>
                {`${t(`sell.bundle.pack_${i + 1}`)} · ${t('sell.bundle.each', { price: money(eachPrice(pack), lang) })}`}
              </Text>
            </View>
            <View style={styles.price}>
              <Text size={15} weight={800}>
                {money(pack.price, lang)}
              </Text>
              {saving > 0 ? (
                <Text size={12} weight={700} color={colors.primaryLightText}>
                  {t('sell.bundle.save', { percent: saving })}
                </Text>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10, marginBottom: 18 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.white,
    cursor: 'pointer',
  },
  on: { borderColor: colors.primary },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.inputBorder },
  dotOn: { borderWidth: 6, borderColor: colors.primary },
  what: { flex: 1, gap: 2 },
  price: { alignItems: 'flex-end', gap: 2 },
});
