import { useTranslation } from 'react-i18next';
import { useLocalSearchParams } from 'expo-router';

import type { UserKind } from '../../hooks/useAdminUsers';
import { AdminPage } from './AdminPage';
import { UsersPanel } from './UsersPanel';

const KINDS = ['all', 'farmer', 'cooperative', 'buyer', 'pending', 'suspended'];

export function UsersScreen() {
  const { t } = useTranslation();
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  return (
    <AdminPage title={t('admin.users.title')} lead={t('admin.users.lead')}>
      <UsersPanel initialKind={KINDS.includes(kind ?? '') ? (kind as UserKind) : undefined} />
    </AdminPage>
  );
}
