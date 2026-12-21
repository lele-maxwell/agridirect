import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatDate } from '../../api/mapListing';
import type { ApiPrice } from '../../api/types';
import { Page } from '../../components/Page';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useLang } from '../../hooks/useFormat';
import { usePrices } from '../../hooks/useMarketPrices';
import { formatXAF } from '../../i18n/format';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { changeOf } from './change';

// Market prices: indicative prices the team types in, each with its market, unit and date.
export function PricesScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const prices = usePrices();
  const name = (p: ApiPrice) => t(`category.${p.slug}`, { defaultValue: p.name[lang] });

  return (
    <Page>
      <Wrap style={styles.wrap}>
        <Text accessibilityRole="header" size={24} weight={800} tracking={-0.01}>
          {t('prices.title')}
        </Text>
        <Text size={14} muted style={styles.lead}>
          {t('prices.lead')}
        </Text>
        {prices.isPending ? <StateNotice kind="loading" /> : null}
        {prices.isError ? <StateNotice kind="error" onRetry={() => void prices.refetch()} /> : null}
        {prices.data && prices.data.length === 0 ? (
          <Text size={14} muted>
            {t('prices.empty')}
          </Text>
        ) : null}
        {prices.data && prices.data.length > 0 ? (
          <View style={styles.table}>
            {prices.data.map((p, i) => {
              const change = changeOf(p);
              return (
                <View key={p.slug} style={[styles.row, i > 0 && styles.divider]}>
                  <View style={styles.name}>
                    <Text size={15} weight={800}>
                      {name(p)}
                    </Text>
                    <Text size={12} muted>
                      {[
                        p.market,
                        p.updated_at ? formatDate(p.updated_at, lang) : null,
                        p.source ? t('prices.source', { source: p.source }) : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </View>
                  <View style={styles.price}>
                    <Text size={15} weight={800}>
                      {formatXAF(p.price ?? 0, lang)} <Text size={12} muted>{`/ ${p.unit}`}</Text>
                    </Text>
                    <Text
                      size={12}
                      weight={700}
                      color={
                        change === null ? colors.muted : change > 0 ? colors.danger : colors.primaryLightText
                      }
                    >
                      {change === null ? '–' : `${change > 0 ? '▲' : '▼'} ${Math.abs(change)}%`}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
      </Wrap>
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 24, paddingBottom: 32 },
  lead: { marginTop: 6, marginBottom: 18, lineHeight: 21 },
  table: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 18 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  name: { flex: 1 },
  price: { alignItems: 'flex-end', gap: 2 },
});
