import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { formatDate } from '../../api/mapListing';
import type { ApiAdminPurchase } from '../../api/types';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useAdminBundles } from '../../hooks/useBundles';
import { useLang } from '../../hooks/useFormat';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { AdminPage } from './AdminPage';

const COLS = [2.2, 1.5, 1.2, 1.2, 1.4, 1.4];
const ink: Record<ApiAdminPurchase['status'], string> = {
  pending: colors.infoText,
  processing: colors.infoText,
  paid: colors.primaryLightText,
  failed: colors.danger,
  expired: colors.muted,
};

const money = (n: number, lang: string) =>
  `${new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-GB').format(n)} XAF`;

// More > Bundles & payments: what sellers paid for extra space, and what is running.
export function BundlesScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const bundles = useAdminBundles(true);
  const heads = ['seller', 'number', 'amount', 'status', 'date', 'ends'];
  return (
    <AdminPage title={t('admin.more.bundles')} lead={t('admin.bundles.lead')}>
      <View style={styles.column}>
        {bundles.isPending ? <StateNotice kind="loading" /> : null}
        {bundles.isError ? <StateNotice kind="error" onRetry={() => void bundles.refetch()} /> : null}
        {bundles.data ? (
          <>
            <View style={styles.stats}>
              <View style={styles.stat}>
                <Text size={13} muted>
                  {t('admin.bundles.confirmed')}
                </Text>
                <Text size={22} weight={800}>
                  {money(bundles.data.confirmed_total, lang)}
                </Text>
              </View>
              <View style={styles.stat}>
                <Text size={13} muted>
                  {t('admin.bundles.active')}
                </Text>
                <Text size={22} weight={800}>
                  {bundles.data.active}
                </Text>
              </View>
            </View>
            {bundles.data.purchases.length === 0 ? (
              <Text size={14} muted>
                {t('admin.bundles.none')}
              </Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.table}>
                <View style={styles.inner}>
                  <View style={[styles.row, styles.head]}>
                    {heads.map((h, i) => (
                      <Text key={h} size={13} weight={800} muted style={{ flex: COLS[i] }}>
                        {t(`admin.bundles.col_${h}`)}
                      </Text>
                    ))}
                  </View>
                  {bundles.data.purchases.map((p) => (
                    <View key={p.id} style={[styles.row, styles.body]}>
                      <Text size={14} weight={800} style={{ flex: COLS[0] }}>
                        {p.seller_name}
                      </Text>
                      <Text size={14} muted style={{ flex: COLS[1] }}>
                        {`${p.channel === 'cm.mtn' ? 'MTN' : 'Orange'} …${p.phone_last3 ?? ''}`}
                      </Text>
                      <Text size={14} style={{ flex: COLS[2] }}>
                        {money(p.amount, lang)}
                      </Text>
                      <View style={{ flex: COLS[3], alignItems: 'flex-start' }}>
                        <Text size={12} weight={700} color={ink[p.status]} style={styles.pill}>
                          {t(`admin.bundles.status_${p.status}`)}
                        </Text>
                      </View>
                      <Text size={14} muted style={{ flex: COLS[4] }}>
                        {formatDate(p.created_at, lang)}
                      </Text>
                      <Text size={14} muted style={{ flex: COLS[5] }}>
                        {p.ends_at ? formatDate(p.ends_at, lang) : '–'}
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            )}
          </>
        ) : null}
        <Text size={12} muted style={styles.note}>
          {t('admin.bundles.note')}
        </Text>
      </View>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: 900, alignSelf: 'center' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 14 },
  stat: {
    flexGrow: 1,
    flexBasis: 220,
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 4,
  },
  table: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  inner: { minWidth: 760, flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18 },
  head: { paddingVertical: 14, backgroundColor: colors.softFill },
  body: { paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.divider },
  pill: {
    backgroundColor: colors.softFill,
    borderRadius: radii.pill,
    paddingVertical: 3,
    paddingHorizontal: 10,
    overflow: 'hidden',
  },
  note: { marginTop: 14, lineHeight: 18 },
});
