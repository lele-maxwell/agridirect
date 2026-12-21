import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '../../components/Icon';
import { Chips } from '../../components/Chips';
import type { SelectOption } from '../../components/SelectPill';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useAdminUsers, useSuspend, type UserKind } from '../../hooks/useAdminUsers';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { useBreakpoint } from '../../theme/useBreakpoint';
import { UserCard } from './UserCard';
import { UsersTable } from './UsersTable';

const KINDS: UserKind[] = ['all', 'farmer', 'cooperative', 'buyer', 'pending', 'suspended'];

// Everyone registered, with a chip filter and a search. Suspend or block from each card.
export function UsersPanel({ initialKind = 'all' }: { initialKind?: UserKind }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<UserKind>(initialKind);
  const [search, setSearch] = useState('');
  const users = useAdminUsers(kind, search.trim(), true);
  const change = useSuspend();
  const { isWeb } = useBreakpoint();
  const options: SelectOption<UserKind>[] = KINDS.map((k) => ({
    value: k,
    label: t(`admin.users.kind_${k}`),
  }));
  return (
    <>
      <View style={styles.toolbar}>
        <View style={styles.search}>
          <Icon name="search" size={16} color={colors.muted} />
          <TextInput
            accessibilityLabel={t('admin.users.search')}
            placeholder={t('admin.users.searchHint')}
            placeholderTextColor={colors.muted}
            value={search}
            onChangeText={setSearch}
            maxLength={60}
            style={styles.input}
          />
        </View>
        <Chips label={t('admin.users.show')} value={kind} options={options} onChange={setKind} />
      </View>
      {users.data ? (
        <Text size={13} muted style={styles.count}>
          {t('admin.users.shown', { count: users.data.length })}
        </Text>
      ) : null}
      {users.isPending ? <StateNotice kind="loading" /> : null}
      {users.isError ? <StateNotice kind="error" onRetry={() => void users.refetch()} /> : null}
      {change.isError ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t('admin.failed')}
        </Text>
      ) : null}
      {users.data?.length === 0 ? (
        <Text size={13} muted style={styles.empty}>
          {t('admin.users.empty')}
        </Text>
      ) : null}
      {users.data && isWeb ? <UsersTable users={users.data} /> : null}
      {isWeb
        ? null
        : users.data?.map((u) => (
            <UserCard
              key={u.id}
              user={u}
              busy={change.isPending}
              onChange={(suspend, reason) => change.mutate({ id: u.id, suspend, reason })}
            />
          ))}
    </>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginBottom: 10 },
  search: {
    flexGrow: 1,
    flexBasis: 280,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
  },
  input: { flex: 1, fontSize: 15, color: colors.text, outlineStyle: 'none' } as never,
  count: { marginBottom: 10 },
  error: { color: colors.danger, marginBottom: 12 },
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
