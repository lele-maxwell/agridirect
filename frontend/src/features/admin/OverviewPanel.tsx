import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useAdminOverview } from '../../hooks/useAdminOverview';
import type { UserKind } from '../../hooks/useAdminUsers';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

/** Where a tile or a line takes the admin. */
export type OverviewTarget =
  | { section: 'users'; kind: UserKind }
  | { section: 'listings'; tab: 'pending_review' | 'active' }
  | { section: 'sellers' }
  | { section: 'reports' }
  | { section: 'stale' };

// The first thing an admin sees: six numbers and what is waiting. Each opens its list.
export function OverviewPanel({ onOpen }: { onOpen: (target: OverviewTarget) => void }) {
  const { t } = useTranslation();
  const overview = useAdminOverview(true);
  if (overview.isPending) return <StateNotice kind="loading" />;
  if (!overview.data) return <StateNotice kind="error" onRetry={() => void overview.refetch()} />;
  const o = overview.data;
  const toReview = o.sellers_to_review + o.listings_to_review;

  const tiles: { key: string; n: number; warn?: boolean; to: OverviewTarget }[] = [
    { key: 'farmers', n: o.farmers, to: { section: 'users', kind: 'farmer' } },
    { key: 'cooperatives', n: o.cooperatives, to: { section: 'users', kind: 'cooperative' } },
    { key: 'buyers', n: o.buyers, to: { section: 'users', kind: 'buyer' } },
    { key: 'live', n: o.live_listings, to: { section: 'listings', tab: 'active' } },
    {
      key: 'toReview',
      n: toReview,
      warn: toReview > 0,
      to: o.sellers_to_review > 0 ? { section: 'sellers' } : { section: 'listings', tab: 'pending_review' },
    },
    { key: 'reports', n: o.open_reports, warn: o.open_reports > 0, to: { section: 'reports' } },
  ];

  const all: { key: string; n: number; to?: OverviewTarget }[] = [
    { key: 'sellers', n: o.sellers_to_review, to: { section: 'sellers' } },
    { key: 'listings', n: o.listings_to_review, to: { section: 'listings', tab: 'pending_review' } },
    { key: 'reports', n: o.open_reports, to: { section: 'reports' } },
    { key: 'stale', n: o.stale_listings, to: { section: 'stale' } },
  ];
  const lines = all.filter((l) => l.n > 0);

  return (
    <>
      <View style={styles.grid}>
        {tiles.map((tile) => (
          <Pressable
            key={tile.key}
            accessibilityRole="button"
            accessibilityLabel={`${t(`admin.overview.tile_${tile.key}`)}: ${tile.n}`}
            onPress={() => onOpen(tile.to)}
            style={styles.tile}
          >
            <Text size={28} weight={800} color={tile.warn ? colors.warning : colors.text}>
              {String(tile.n)}
            </Text>
            <Text size={13} muted>
              {t(`admin.overview.tile_${tile.key}`)}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text size={15} weight={800} style={styles.heading}>
        {t('admin.overview.attention')}
      </Text>
      {lines.length === 0 ? (
        <Text size={13} muted style={styles.empty}>
          {t('admin.overview.caughtUp')}
        </Text>
      ) : null}
      {lines.map((l) => (
        <Pressable
          key={l.key}
          accessibilityRole={l.to ? 'button' : 'text'}
          disabled={!l.to}
          onPress={() => l.to && onOpen(l.to)}
          style={styles.line}
        >
          <Text size={14} style={styles.lineText}>
            {t(`admin.overview.line_${l.key}`, { count: l.n })}
          </Text>
          {l.to ? (
            <Text size={13} weight={700} color={colors.primary}>
              {t('admin.overview.open')}
            </Text>
          ) : null}
        </Pressable>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 18 },
  tile: {
    flexBasis: '48%',
    flexGrow: 1,
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  heading: { marginBottom: 10 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 8,
  },
  lineText: { flex: 1 },
  empty: {
    textAlign: 'center',
    padding: 22,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    borderRadius: radii.hero,
    backgroundColor: colors.white,
  },
});
