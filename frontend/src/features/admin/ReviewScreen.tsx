import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { Chips } from '../../components/Chips';
import type { SelectOption } from '../../components/SelectPill';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useAdminListings, useReviewListing } from '../../hooks/useMyListings';
import { useAdminSellers, useReview } from '../../hooks/useSeller';
import { AdminGrid, AdminPage, adminStyles } from './AdminPage';
import { ListingQueue } from './ListingQueue';
import { ListingRow } from './ListingRow';
import { SellerRow } from './SellerRow';
import { SellersQueue } from './SellersQueue';

type Show = 'all' | 'sellers' | 'listings';

// Sellers and listings waiting for the team, side by side. "All" is what needs a decision now.
export function ReviewScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ show?: string }>();
  const [show, setShow] = useState<Show>(
    params.show === 'sellers' || params.show === 'listings' ? params.show : 'all',
  );
  const sellers = useAdminSellers('pending', true);
  const listings = useAdminListings('pending_review', true);
  const decideSeller = useReview();
  const decideListing = useReviewListing();
  const waiting = (sellers.data?.length ?? 0) + (listings.data?.length ?? 0);
  const options: SelectOption<Show>[] = [
    { value: 'all', label: `${t('admin.review.all')} (${waiting})` },
    { value: 'sellers', label: t('admin.sellers') },
    { value: 'listings', label: t('admin.listings') },
  ];
  return (
    <AdminPage title={t('admin.title')} lead={t('admin.lead')}>
      <View style={adminStyles.chips}>
        <Chips label={t('admin.tabs')} value={show} options={options} onChange={setShow} />
      </View>
      {show === 'sellers' ? <SellersQueue /> : null}
      {show === 'listings' ? <ListingQueue /> : null}
      {show === 'all' ? (
        <>
          {sellers.isPending || listings.isPending ? <StateNotice kind="loading" /> : null}
          {sellers.isError || listings.isError ? (
            <StateNotice
              kind="error"
              onRetry={() => {
                void sellers.refetch();
                void listings.refetch();
              }}
            />
          ) : null}
          {decideSeller.isError || decideListing.isError ? (
            <Text size={13} weight={700} style={adminStyles.error} accessibilityRole="alert">
              {t('admin.failed')}
            </Text>
          ) : null}
          {sellers.data && listings.data && waiting === 0 ? (
            <Text size={13} muted style={adminStyles.empty}>
              {t('admin.empty')}
            </Text>
          ) : null}
          <AdminGrid>
            {[
              ...(listings.data ?? []).map((l) => (
                <ListingRow
                  key={`l${l.id}`}
                  listing={l}
                  busy={decideListing.isPending}
                  onDecide={(approve) => decideListing.mutate({ id: l.id, approve })}
                />
              )),
              ...(sellers.data ?? []).map((s) => (
                <SellerRow
                  key={`s${s.id}`}
                  seller={s}
                  busy={decideSeller.isPending}
                  onDecide={(decision, reason) => decideSeller.mutate({ id: s.id, decision, reason })}
                />
              )),
            ]}
          </AdminGrid>
        </>
      ) : null}
    </AdminPage>
  );
}
