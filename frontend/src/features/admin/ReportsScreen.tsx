import { useTranslation } from 'react-i18next';

import { AdminPage } from './AdminPage';
import { ReportsPanel } from './ReportsPanel';

export function ReportsScreen() {
  const { t } = useTranslation();
  return (
    <AdminPage title={t('admin.reports.title')} lead={t('admin.reports.lead')}>
      <ReportsPanel />
    </AdminPage>
  );
}
