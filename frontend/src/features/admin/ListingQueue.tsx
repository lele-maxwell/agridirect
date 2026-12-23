import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Chips } from '../../components/Chips';
import type { SelectOption } from '../../components/SelectPill';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useAdminListings, useReviewListing } from '../../hooks/useMyListings';
import { colors } from '../../theme/colors';
import { AdminGrid } from './AdminPage';
import { ListingRow } from './ListingRow';
import { radii } from '../../theme/tokens';

type Tab = 'pending_review' | 'active' | 'rejected';

// New listings wait here before buyers can see them.
export function ListingQueue({ initialTab = 'pending_review' }: { initialTab?: Tab }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>(initialTab);
  const listings = useAdminListings(tab, true);
  const review = useReviewListing();
  const tabs: SelectOption<Tab>[] = (['pending_review', 'active', 'rejected'] as const).map((v) => ({
    value: v,
    label: t(`admin.listingTab_${v}`),
  }));
  return (
    <>
      <View style={styles.tabs}>
        <Chips label={t('admin.tabs')} value={tab} options={tabs} onChange={setTab} />
      </View>
      {listings.isPending ? <StateNotice kind="loading" /> : null}
      {listings.isError ? <StateNotice kind="error" onRetry={() => void listings.refetch()} /> : null}
      {review.isError ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t('admin.failed')}
        </Text>
      ) : null}
      {listings.data?.length === 0 ? (
        <Text size={13} muted style={styles.empty}>
          {t('admin.empty')}
        </Text>
      ) : null}
      <AdminGrid>
        {(listings.data ?? []).map((l) => (
          <ListingRow
            key={l.id}
            listing={l}
            busy={review.isPending}
            onDecide={(approve) => review.mutate({ id: l.id, approve })}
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
