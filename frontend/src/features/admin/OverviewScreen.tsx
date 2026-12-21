import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '../../components/Icon';
import { Page } from '../../components/Page';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useAdminOverview } from '../../hooks/useAdminOverview';
import { useGo } from '../../hooks/useGo';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { AdminGate } from './AdminPage';

const hour = () => new Date().getHours();
const greeting = () => (hour() < 12 ? 'morning' : hour() < 18 ? 'afternoon' : 'evening');

// The admin's first page: a dark band with the six numbers, then what needs attention.
export function OverviewScreen() {
  const { t } = useTranslation();
  const go = useGo();
  const overview = useAdminOverview(true);
  const o = overview.data;
  const toReview = o ? o.sellers_to_review + o.listings_to_review : 0;

  const tiles = o
    ? [
        { key: 'farmers', n: o.farmers, to: '/admin/users?kind=farmer' },
        { key: 'cooperatives', n: o.cooperatives, to: '/admin/users?kind=cooperative' },
        { key: 'buyers', n: o.buyers, to: '/admin/users?kind=buyer' },
        { key: 'live', n: o.live_listings, to: '/admin/review?show=listings' },
        { key: 'toReview', n: toReview, to: '/admin/review' },
        { key: 'reports', n: o.open_reports, to: '/admin/reports' },
      ]
    : [];
  const cards = o
    ? [
        { key: 'review', n: toReview, to: '/admin/review' },
        { key: 'reports', n: o.open_reports, to: '/admin/reports' },
        { key: 'stale', n: o.stale_listings, to: '/admin/stale' },
      ]
    : [];

  return (
    <AdminGate>
      <Page>
        <View style={styles.band}>
          <Wrap style={styles.bandInner}>
            <Text size={12} weight={700} tracking={0.08} color="rgba(255,255,255,.7)">
              {t('admin.overview.eyebrow').toUpperCase()}
            </Text>
            <Text accessibilityRole="header" size={32} weight={800} tracking={-0.02} color={colors.white}>
              {t(`admin.overview.hello_${greeting()}`)}
            </Text>
            <View style={styles.tiles}>
              {tiles.map((tile) => (
                <Pressable
                  key={tile.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${t(`admin.overview.tile_${tile.key}`)}: ${tile.n}`}
                  onPress={() => go(tile.to)}
                  style={styles.tile}
                >
                  <Text size={28} weight={800} color={colors.white}>
                    {String(tile.n)}
                  </Text>
                  <Text size={13} color="rgba(255,255,255,.75)">
                    {t(`admin.overview.tile_${tile.key}`)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Wrap>
        </View>
        <Wrap style={styles.body}>
          {overview.isPending ? <StateNotice kind="loading" /> : null}
          {overview.isError ? <StateNotice kind="error" onRetry={() => void overview.refetch()} /> : null}
          {o ? (
            <>
              <Text size={20} weight={800} style={styles.heading}>
                {t('admin.overview.attention')}
              </Text>
              <View style={styles.cards}>
                {cards.map((c) => (
                  <Pressable
                    key={c.key}
                    accessibilityRole="button"
                    onPress={() => go(c.to)}
                    style={styles.card}
                  >
                    <Text size={28} weight={800} color={colors.primary} style={styles.n}>
                      {String(c.n)}
                    </Text>
                    <View style={styles.cardText}>
                      <Text size={16} weight={800}>
                        {t(`admin.overview.card_${c.key}`)}
                      </Text>
                      <Text size={14} muted>
                        {t(`admin.overview.cardHint_${c.key}`)}
                      </Text>
                    </View>
                    <Icon name="chevronRight" size={18} color={colors.muted} />
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}
        </Wrap>
      </Page>
    </AdminGate>
  );
}

const styles = StyleSheet.create({
  band: { backgroundColor: colors.primary },
  bandInner: { paddingTop: 30, paddingBottom: 28, gap: 6 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14 },
  tile: {
    flexGrow: 1,
    flexBasis: 150,
    backgroundColor: 'rgba(255,255,255,.1)',
    borderRadius: radii.stat,
    padding: 14,
  },
  body: { paddingTop: 26, paddingBottom: 40 },
  heading: { marginBottom: 14 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  card: {
    flexGrow: 1,
    flexBasis: 300,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    cursor: 'pointer',
  },
  n: { minWidth: 34 },
  cardText: { flex: 1 },
});
