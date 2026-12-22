import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { formatAge } from '../../api/mapListing';
import type { ApiPrice } from '../../api/types';
import { Photo } from '../../components/Photo';
import { Text } from '../../components/Text';
import { useGo } from '../../hooks/useGo';
import { formatXAF } from '../../i18n/format';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { sentAt } from '../sell/requestTime';
import { changeOf } from './change';
import { Sparkline } from './Sparkline';

// Share of the width of each column: produce, price, market, updated, change, lowest, trend.
const COLS = [2.3, 1.7, 1.6, 1.3, 1.2, 1.7, 1.4];
const HEADS = ['produce', 'price', 'market', 'updated', 'change', 'lowest', 'trend'];

// The public prices as a table. Wide enough for every column: a phone scrolls sideways. Tap a row to see
// the listings for that produce.
export function PriceTable({ prices, lang }: { prices: ApiPrice[]; lang: 'en' | 'fr' }) {
  const { t } = useTranslation();
  const go = useGo();
  const name = (p: ApiPrice) => t(`category.${p.slug}`, { defaultValue: p.name[lang] });
  const money = (n: number | null, unit: string | null) =>
    n === null ? '–' : `${formatXAF(n, lang)} / ${unit ?? ''}`;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.table}
      contentContainerStyle={styles.fill}
    >
      <View style={styles.inner}>
        <View style={[styles.row, styles.head]}>
          {HEADS.map((h, i) => (
            <Text key={h} size={13} weight={800} style={{ flex: COLS[i] }}>
              {t(`prices.col_${h}`)}
            </Text>
          ))}
        </View>
        {prices.map((p) => {
          const change = changeOf(p);
          return (
            <Pressable
              key={p.slug}
              accessibilityRole="button"
              accessibilityLabel={name(p)}
              onPress={() => go(`/produce?category=${p.slug}`)}
              style={[styles.row, styles.body]}
            >
              <View style={[styles.cell, { flex: COLS[0] }]}>
                <Photo label={name(p)} labelSize={7} radius={radii.pill} style={styles.circle} />
                <Text size={14} weight={800} style={styles.shrink}>
                  {name(p)}
                </Text>
              </View>
              <Text size={14} weight={800} style={{ flex: COLS[1] }}>
                {money(p.price, p.unit)}
              </Text>
              <View style={{ flex: COLS[2] }}>
                <Text size={14} muted>
                  {p.market ?? '–'}
                </Text>
                {p.source ? (
                  <Text size={11} muted>
                    {t('prices.source', { source: p.source })}
                  </Text>
                ) : null}
              </View>
              <Text size={14} muted style={{ flex: COLS[3] }}>
                {p.updated_at ? formatAge(sentAt(p.updated_at), lang) : '–'}
              </Text>
              <Text
                size={14}
                weight={800}
                color={change === null ? colors.muted : change > 0 ? colors.primaryLightText : colors.danger}
                style={{ flex: COLS[4] }}
              >
                {change === null ? '–' : `${change > 0 ? '+' : '−'}${Math.abs(change)}%`}
              </Text>
              <Text size={14} muted style={{ flex: COLS[5] }}>
                {money(p.lowest, p.unit)}
              </Text>
              <View style={{ flex: COLS[6] }}>
                {p.trend.length >= 2 ? (
                  <Sparkline points={p.trend} />
                ) : (
                  <Text size={14} muted>
                    –
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  table: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  fill: { flexGrow: 1 },
  inner: { minWidth: 900, flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18 },
  head: { paddingVertical: 16, backgroundColor: colors.softFill },
  body: { paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.divider, cursor: 'pointer' },
  cell: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  shrink: { flexShrink: 1 },
  circle: { width: 38, height: 38 },
});
