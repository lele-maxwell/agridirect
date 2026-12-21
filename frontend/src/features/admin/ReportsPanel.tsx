import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Chips } from '../../components/Chips';
import type { SelectOption } from '../../components/SelectPill';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useAdminReports, useHandleReport } from '../../hooks/useAdminReports';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { AdminGrid } from './AdminPage';
import { ReportCard } from './ReportCard';

type Tab = 'open' | 'handled';

// Buyer reports, one card per reported listing.
export function ReportsPanel() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('open');
  const reports = useAdminReports(tab, true);
  const act = useHandleReport();
  const tabs: SelectOption<Tab>[] = (['open', 'handled'] as const).map((v) => ({
    value: v,
    label: t(`admin.reports.tab_${v}`),
  }));
  return (
    <>
      <View style={styles.tabs}>
        <Chips label={t('admin.tabs')} value={tab} options={tabs} onChange={setTab} />
      </View>
      {reports.isPending ? <StateNotice kind="loading" /> : null}
      {reports.isError ? <StateNotice kind="error" onRetry={() => void reports.refetch()} /> : null}
      {act.isError ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t('admin.failed')}
        </Text>
      ) : null}
      {reports.data?.length === 0 ? (
        <Text size={13} muted style={styles.empty}>
          {t('admin.reports.empty')}
        </Text>
      ) : null}
      <AdminGrid>
        {(reports.data ?? []).map((r) => (
          <ReportCard
            key={`${r.listing_id}-${r.status}`}
            report={r}
            busy={act.isPending}
            onAct={(action, reason) => act.mutate({ listingId: r.listing_id, action, reason })}
          />
        ))}
      </AdminGrid>
    </>
  );
}

const styles = StyleSheet.create({
  tabs: { alignItems: 'flex-start', marginBottom: 14 },
  empty: {
    textAlign: 'center',
    padding: 22,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    borderRadius: radii.hero,
    backgroundColor: colors.white,
  },
  error: { color: colors.danger, marginBottom: 12 },
});
