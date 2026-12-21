import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { formatDate } from '../../api/mapListing';
import type { ApiAdminUser } from '../../api/types';
import { Text } from '../../components/Text';
import { initials } from '../../components/shell/nav';
import { useGo } from '../../hooks/useGo';
import { useLang } from '../../hooks/useFormat';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

const ink: Record<ApiAdminUser['account_status'], string> = {
  active: colors.primaryLightText,
  pending: colors.infoText,
  rejected: colors.danger,
  suspended: colors.danger,
};

const COLS = [2.4, 1.4, 1.9, 1.6, 1.1, 1.3, 1.2];

// The users list as a table on a wide screen. Tap a row to see the person's card with Suspend or Block.
export function UsersTable({ users }: { users: ApiAdminUser[] }) {
  const { t } = useTranslation();
  const lang = useLang();
  const go = useGo();
  const heads = ['name', 'type', 'phone', 'town', 'joined', 'activity', 'status'];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.table}>
      <View style={styles.inner}>
        <View style={[styles.row, styles.head]}>
          {heads.map((h, i) => (
            <Text key={h} size={13} weight={800} muted style={{ flex: COLS[i] }}>
              {t(`admin.users.col_${h}`)}
            </Text>
          ))}
        </View>
        {users.map((u) => {
          const name = u.display_name ?? u.full_name;
          const buyer = u.role === 'buyer';
          return (
            <View key={u.id}>
              <Pressable
                accessibilityRole="button"
                onPress={() => go(`/admin/users/${u.id}`)}
                style={[styles.row, styles.body]}
              >
                <View style={[styles.cell, { flex: COLS[0] }]}>
                  <View style={styles.avatar}>
                    <Text size={11} weight={800}>
                      {initials(name)}
                    </Text>
                  </View>
                  <Text size={14} weight={800} style={styles.shrink}>
                    {name}
                  </Text>
                </View>
                <Text size={14} muted style={{ flex: COLS[1] }}>
                  {t(`admin.users.role_${u.role}`)}
                </Text>
                <Text size={14} style={{ flex: COLS[2] }}>
                  {u.phone}
                </Text>
                <Text size={14} muted style={{ flex: COLS[3] }}>
                  {u.town ?? '–'}
                </Text>
                <Text size={14} muted style={{ flex: COLS[4] }}>
                  {formatDate(u.created_at, lang)}
                </Text>
                <Text size={14} style={{ flex: COLS[5] }}>
                  {t(buyer ? 'admin.users.requests' : 'admin.users.listings', { count: u.activity })}
                </Text>
                <View style={{ flex: COLS[6], alignItems: 'flex-start' }}>
                  <Text size={12} weight={700} color={ink[u.account_status]} style={styles.pill}>
                    {t(`sell.account_${u.account_status}`)}
                  </Text>
                </View>
              </Pressable>
            </View>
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
  // Wide enough for every column; a phone scrolls sideways instead of switching to cards.
  inner: { minWidth: 880, flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18 },
  head: { paddingVertical: 14, backgroundColor: colors.softFill },
  body: { paddingVertical: 14, borderTopWidth: 1, borderTopColor: colors.divider, cursor: 'pointer' },
  pill: {
    backgroundColor: colors.softFill,
    borderRadius: radii.pill,
    paddingVertical: 3,
    paddingHorizontal: 10,
    overflow: 'hidden',
  },
  cell: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  shrink: { flexShrink: 1 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.softFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
