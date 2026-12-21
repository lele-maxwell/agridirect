import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatDate } from '../../api/mapListing';
import { Icon } from '../../components/Icon';
import { initials } from '../../components/shell/nav';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useAdminUsers, useSuspend } from '../../hooks/useAdminUsers';
import { useGo } from '../../hooks/useGo';
import { useLang } from '../../hooks/useFormat';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { AdminPage } from './AdminPage';
import { statusInk } from './UserCard';
import { UserActions } from './UserActions';

// One person, as on the prototype's user page: who they are, the facts, and Suspend or Block.
export function UserDetailScreen({ id }: { id: string }) {
  const { t } = useTranslation();
  const lang = useLang();
  const go = useGo();
  const users = useAdminUsers('all', '', true);
  const change = useSuspend();
  const user = users.data?.find((u) => u.id === id);
  const buyer = user?.role === 'buyer';

  return (
    <AdminPage title={user ? (user.display_name ?? user.full_name) : t('admin.users.title')}>
      <View style={styles.column}>
        <Pressable accessibilityRole="link" onPress={() => go('/admin/users')} style={styles.back}>
          <Icon name="chevronLeft" size={16} color={colors.primary} />
          <Text size={14} weight={700} color={colors.primary}>
            {t('admin.users.title')}
          </Text>
        </Pressable>
        {users.isPending ? <StateNotice kind="loading" /> : null}
        {users.isError ? <StateNotice kind="error" onRetry={() => void users.refetch()} /> : null}
        {users.data && !user ? (
          <Text size={14} muted>
            {t('admin.users.empty')}
          </Text>
        ) : null}
        {user ? (
          <>
            <View style={styles.head}>
              <View style={styles.avatar}>
                <Text size={20} weight={800} color={colors.white}>
                  {initials(user.display_name ?? user.full_name)}
                </Text>
              </View>
              <View style={styles.headText}>
                <Text size={20} weight={800}>
                  {user.display_name ?? user.full_name}
                </Text>
                <Text size={13} muted>
                  {[t(`admin.users.role_${user.role}`), user.town].filter(Boolean).join(' · ')}
                </Text>
                <Text size={12} weight={700} color={statusInk[user.account_status]} style={styles.pill}>
                  {t(`sell.account_${user.account_status}`)}
                </Text>
              </View>
            </View>
            <View style={styles.rows}>
              {[
                ...(user.display_name ? [['contact', user.full_name]] : []),
                ['phone', user.phone],
                ['since', formatDate(user.created_at, lang)],
                [buyer ? 'requests' : 'listings', String(user.activity)],
              ].map(([k, v], i) => (
                <View key={k} style={[styles.row, i > 0 && styles.divider]}>
                  <Text size={13} muted>
                    {t(`admin.users.detail_${k}`)}
                  </Text>
                  <Text size={14} weight={800}>
                    {v}
                  </Text>
                </View>
              ))}
            </View>
            {change.isError ? (
              <Text size={13} weight={700} color={colors.danger} accessibilityRole="alert">
                {t('admin.failed')}
              </Text>
            ) : null}
            <UserActions
              user={user}
              busy={change.isPending}
              onChange={(suspend, reason) => change.mutate({ id: user.id, suspend, reason })}
            />
          </>
        ) : null}
      </View>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 14, cursor: 'pointer' },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    marginBottom: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: { flex: 1, gap: 2 },
  pill: { marginTop: 4 },
  rows: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 16 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
});
