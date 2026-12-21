import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Field } from '../../components/Field';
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
      <View style={styles.chips}>
        <Chips label={t('admin.users.show')} value={kind} options={options} onChange={setKind} />
      </View>
      <Field
        label={t('admin.users.search')}
        value={search}
        onChangeText={setSearch}
        maxLength={60}
        placeholder={t('admin.users.searchHint')}
      />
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
      {users.data && isWeb ? (
        <UsersTable
          users={users.data}
          busy={change.isPending}
          onChange={(id, suspend, reason) => change.mutate({ id, suspend, reason })}
        />
      ) : null}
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
  chips: { marginBottom: 14 },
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
