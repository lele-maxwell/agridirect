import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { formatAge } from '../../api/mapListing';
import type { ApiPrice } from '../../api/types';
import { Photo } from '../../components/Photo';
import { Text } from '../../components/Text';
import { useGo } from '../../hooks/useGo';
import { formatXAF } from '../../i18n/format';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { useBreakpoint } from '../../theme/useBreakpoint';
import { sentAt } from '../sell/requestTime';
import { changeOf } from './change';
import { Sparkline } from './Sparkline';

// Width of each scrolling column: price, market, updated, change, lowest, trend.
// Phone widths scroll sideways; the web widths add up to less than the page column, so no scrolling.
const PHONE_COLS = [112, 112, 100, 112, 140, 112];
const WEB_COLS = [140, 140, 115, 125, 150, 120];
const HEADS = ['price', 'market', 'updated', 'change', 'lowest', 'trend'];
const ROW = 72;
const HEAD = 56;

// The public prices as a table. The Produce column stays in place; the other columns scroll sideways on
// a phone. Tap a row to see the listings for that produce.
export function PriceTable({ prices, lang }: { prices: ApiPrice[]; lang: 'en' | 'fr' }) {
  const { t } = useTranslation();
  const go = useGo();
  const { isWeb } = useBreakpoint();
  const fixedWidth = isWeb ? 270 : 148;
  // Phone sizes follow the prototype: smaller text, tighter rows.
  const fs = isWeb ? 15 : 13;
  const hs = isWeb ? 15 : 12;
  const rowH = isWeb ? ROW : 57;
  const headH = isWeb ? HEAD : 39;
  const padX = isWeb ? 20 : 11;
  const chip = isWeb ? 40 : 32;
  const COLS = isWeb ? WEB_COLS : PHONE_COLS;
  const name = (p: ApiPrice) => t(`category.${p.slug}`, { defaultValue: p.name[lang] });
  const money = (n: number | null, unit: string | null) =>
    n === null ? '–' : `${formatXAF(n, lang)} / ${unit ?? ''}`;
  const cellStyle = { paddingHorizontal: padX, justifyContent: 'center' as const };
  const headStyle = [styles.head, { height: headH }];
  const bodyStyle = [styles.body, { height: rowH }];
  const open = (p: ApiPrice) => go(`/produce?category=${p.slug}`);

  return (
    <View style={styles.table}>
      <View style={[styles.fixed, { width: fixedWidth }]}>
        <View style={[headStyle, cellStyle]}>
          <Text size={hs} weight={800}>
            {t('prices.col_produce')}
          </Text>
        </View>
        {prices.map((p) => (
          <Pressable
            key={p.slug}
            accessibilityRole="button"
            accessibilityLabel={name(p)}
            onPress={() => open(p)}
            style={[bodyStyle, cellStyle, styles.produce]}
          >
            <Photo label={name(p)} labelSize={6} radius={radii.pill} style={{ width: chip, height: chip }} />
            <Text size={fs} weight={800} style={styles.shrink} numberOfLines={2}>
              {name(p)}
            </Text>
          </Pressable>
        ))}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={!isWeb}
        style={styles.scroll}
        contentContainerStyle={styles.fill}
      >
        <View style={styles.fill}>
          <View style={styles.line}>
            {HEADS.map((h, i) => (
              <View
                key={h}
                style={[headStyle, cellStyle, { flexGrow: COLS[i], flexBasis: COLS[i], minWidth: COLS[i] }]}
              >
                <Text size={hs} weight={800}>
                  {t(`prices.col_${h}`)}
                </Text>
              </View>
            ))}
          </View>
          {prices.map((p) => {
            const change = changeOf(p);
            return (
              <Pressable key={p.slug} onPress={() => open(p)} style={styles.line}>
                <Cell base={[bodyStyle, cellStyle]} w={COLS[0]}>
                  <Text size={fs} weight={800}>
                    {money(p.price, p.unit)}
                  </Text>
                </Cell>
                <Cell base={[bodyStyle, cellStyle]} w={COLS[1]}>
                  <Text size={fs} muted>
                    {p.market || '–'}
                  </Text>
                  {p.source ? (
                    <Text size={11} muted>
                      {t('prices.source', { source: p.source })}
                    </Text>
                  ) : null}
                </Cell>
                <Cell base={[bodyStyle, cellStyle]} w={COLS[2]}>
                  <Text size={fs} muted>
                    {p.updated_at ? formatAge(sentAt(p.updated_at), lang) : '–'}
                  </Text>
                </Cell>
                <Cell base={[bodyStyle, cellStyle]} w={COLS[3]}>
                  <Text
                    size={fs}
                    weight={800}
                    color={
                      change === null ? colors.muted : change > 0 ? colors.primaryLightText : colors.danger
                    }
                  >
                    {change === null ? '–' : `${change > 0 ? '+' : '−'}${Math.abs(change)}%`}
                  </Text>
                </Cell>
                <Cell base={[bodyStyle, cellStyle]} w={COLS[4]}>
                  <Text size={fs} muted>
                    {money(p.lowest, p.unit)}
                  </Text>
                </Cell>
                <Cell base={[bodyStyle, cellStyle]} w={COLS[5]}>
                  {p.trend.length >= 2 ? (
                    <Sparkline points={p.trend} width={isWeb ? 76 : 92} />
                  ) : (
                    <Text size={fs} muted>
                      –
                    </Text>
                  )}
                </Cell>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

function Cell({ w, base, children }: { w: number; base: StyleProp<ViewStyle>; children: React.ReactNode }) {
  return <View style={[base, { flexGrow: w, flexBasis: w, minWidth: w }]}>{children}</View>;
}

const styles = StyleSheet.create({
  table: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  fixed: { borderRightWidth: 1, borderRightColor: colors.border, backgroundColor: colors.white },
  scroll: { flex: 1 },
  line: { flexDirection: 'row' },
  cellBase: { paddingHorizontal: 20, justifyContent: 'center' },
  head: { height: HEAD, backgroundColor: colors.white },
  body: { height: ROW, borderTopWidth: 1, borderTopColor: colors.divider },
  fill: { flexGrow: 1 },
  produce: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    gap: 8,
    cursor: 'pointer',
  },
  shrink: { flexShrink: 1 },
  circle: { width: 40, height: 40 },
});
