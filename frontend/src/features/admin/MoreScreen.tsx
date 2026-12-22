import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Text } from '../../components/Text';
import { useAuth } from '../../auth/AuthProvider';
import { useAdminOverview } from '../../hooks/useAdminOverview';
import { useGo } from '../../hooks/useGo';
import { useAdminPrices } from '../../hooks/useMarketPrices';
import { useAdminBundles } from '../../hooks/useBundles';
import { useRules } from '../../hooks/useRules';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { AdminPage } from './AdminPage';

// The rest of the admin's tools. Only what is built is listed.
export function MoreScreen() {
  const { t } = useTranslation();
  const go = useGo();
  const auth = useAuth();
  const overview = useAdminOverview(true);
  const prices = useAdminPrices(true);
  const rules = useRules(true);
  const bundles = useAdminBundles(true);
  // Built tools open; the rest are on the roadmap and say so.
  const rows: { key: string; to?: string; value?: string }[] = [
    {
      key: 'prices',
      to: '/admin/prices',
      value: prices.data
        ? `${prices.data.filter((p) => p.price !== null).length} / ${prices.data.length}`
        : '',
    },
    { key: 'update', to: '/admin/update' },
    { key: 'bundles', to: '/admin/bundles', value: bundles.data ? String(bundles.data.active) : '' },
    { key: 'stale', to: '/admin/stale', value: overview.data ? String(overview.data.stale_listings) : '' },
    { key: 'requests', to: '/admin/requests' },
    { key: 'activity', to: '/admin/activity' },
    { key: 'catalog', to: '/admin/catalog' },
    {
      key: 'rules',
      to: '/admin/rules',
      value: rules.data ? t('admin.more.freeValue', { count: rules.data.free_listings }) : '',
    },
  ];
  return (
    <AdminPage title={t('nav.more')}>
      <View style={styles.column}>
        <View style={styles.list}>
          {rows.map((r, i) => (
            <Pressable
              key={r.key}
              accessibilityRole="button"
              accessibilityState={{ disabled: !r.to }}
              disabled={!r.to}
              onPress={() => r.to && go(r.to)}
              style={[styles.row, i > 0 && styles.divider]}
            >
              <Text size={15} weight={700} style={styles.label}>
                {t(`admin.more.${r.key}`)}
              </Text>
              <Text size={14} muted>
                {r.to ? r.value : t('admin.more.soon')}
              </Text>
              {r.to ? <Icon name="chevronRight" size={16} color={colors.muted} /> : null}
            </Pressable>
          ))}
        </View>
        <Button
          label={t('admin.more.logOut')}
          variant="danger"
          style={styles.logOut}
          onPress={auth.signOut}
        />
      </View>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: 660, alignSelf: 'center' },
  list: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
    paddingHorizontal: 18,
    cursor: 'pointer',
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  label: { flex: 1 },
  logOut: { marginTop: 18 },
});
