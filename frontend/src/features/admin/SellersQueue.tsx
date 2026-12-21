import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Chips } from '../../components/Chips';
import type { SelectOption } from '../../components/SelectPill';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useAdminSellers, useReview } from '../../hooks/useSeller';
import { AdminGrid, adminStyles } from './AdminPage';
import { SellerRow } from './SellerRow';

type Tab = 'pending' | 'active' | 'rejected';

// New seller accounts by state: waiting, approved or rejected.
export function SellersQueue() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('pending');
  const sellers = useAdminSellers(tab, true);
  const review = useReview();
  const tabs: SelectOption<Tab>[] = (['pending', 'active', 'rejected'] as const).map((v) => ({
    value: v,
    label: t(`admin.tab_${v}`),
  }));
  return (
    <>
      <View style={adminStyles.chips}>
        <Chips label={t('admin.tabs')} value={tab} options={tabs} onChange={setTab} />
      </View>
      {sellers.isPending ? <StateNotice kind="loading" /> : null}
      {sellers.isError ? <StateNotice kind="error" onRetry={() => void sellers.refetch()} /> : null}
      {review.isError ? (
        <Text size={13} weight={700} style={adminStyles.error} accessibilityRole="alert">
          {t('admin.failed')}
        </Text>
      ) : null}
      {sellers.data?.length === 0 ? (
        <Text size={13} muted style={adminStyles.empty}>
          {t('admin.empty')}
        </Text>
      ) : null}
      <AdminGrid>
        {(sellers.data ?? []).map((s) => (
          <SellerRow
            key={s.id}
            seller={s}
            busy={review.isPending}
            onDecide={(decision, reason) => review.mutate({ id: s.id, decision, reason })}
          />
        ))}
      </AdminGrid>
    </>
  );
}
