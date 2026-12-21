import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Text } from '../../components/Text';
import { useAuth } from '../../auth/AuthProvider';
import { useAdminOverview } from '../../hooks/useAdminOverview';
import { useGo } from '../../hooks/useGo';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { AdminPage } from './AdminPage';

// The rest of the admin's tools. Only what is built is listed.
export function MoreScreen() {
  const { t } = useTranslation();
  const go = useGo();
  const auth = useAuth();
  const overview = useAdminOverview(true);
  const rows = [
    { key: 'stale', to: '/admin/stale', value: overview.data ? String(overview.data.stale_listings) : '' },
    { key: 'requests', to: '/admin/requests', value: '' },
    { key: 'activity', to: '/admin/activity', value: '' },
  ];
  return (
    <AdminPage title={t('nav.more')}>
      <View style={styles.column}>
        <View style={styles.list}>
          {rows.map((r, i) => (
            <Pressable
              key={r.key}
              accessibilityRole="button"
              onPress={() => go(r.to)}
              style={[styles.row, i > 0 && styles.divider]}
            >
              <Text size={15} weight={700} style={styles.label}>
                {t(`admin.more.${r.key}`)}
              </Text>
              <Text size={14} muted>
                {r.value}
              </Text>
              <Icon name="chevronRight" size={16} color={colors.muted} />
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
