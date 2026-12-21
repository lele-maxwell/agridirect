import { useTranslation } from 'react-i18next';

import { ActivityPanel } from './ActivityPanel';
import { AdminPage } from './AdminPage';
import { RequestsPanel } from './RequestsPanel';
import { StalePanel } from './StalePanel';

export function StaleScreen() {
  const { t } = useTranslation();
  return (
    <AdminPage title={t('admin.stale.title')}>
      <StalePanel />
    </AdminPage>
  );
}

export function RequestsScreen() {
  const { t } = useTranslation();
  return (
    <AdminPage title={t('admin.requests.title')}>
      <RequestsPanel />
    </AdminPage>
  );
}

export function ActivityScreen() {
  const { t } = useTranslation();
  return (
    <AdminPage title={t('admin.activity.title')}>
      <ActivityPanel />
    </AdminPage>
  );
}
