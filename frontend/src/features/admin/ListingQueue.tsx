import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, View } from 'react-native';

import type { ApiListingReview } from '../../api/types';
import { Button } from '../../components/Button';
import { Chips } from '../../components/Chips';
import type { SelectOption } from '../../components/SelectPill';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useAdminListings, useReviewListing } from '../../hooks/useMyListings';
import { useCatalog } from '../../hooks/useCatalog';
import { colors } from '../../theme/colors';
import { AdminGrid } from './AdminPage';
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

export function ListingRow({
  listing: l,
  busy,
  onDecide,
}: {
  listing: ApiListingReview;
  busy: boolean;
  onDecide: (approve: boolean) => void;
}) {
  const { t } = useTranslation();
  const { categoryLabel } = useCatalog();
  return (
    <View style={styles.card}>
      <Text size={11} weight={700} muted tracking={0.04}>
        {categoryLabel(l.category).toUpperCase()}
      </Text>
      <Text size={16} weight={800} style={styles.name}>
        {l.title}
      </Text>
      <Text size={13} muted>
        {l.seller_name} · {l.town}
      </Text>
      <Text size={13} muted>
        {t(`unit.${l.unit}`, { count: l.quantity, n: l.quantity })} · {t('admin.minOrderShort')}:{' '}
        {l.min_order_qty} · {l.price === null ? t('admin.askPrice') : `${l.price} XAF`}
      </Text>
      <Text size={13} muted>
        {t('sell.listing.until')}: {l.available_until}
      </Text>
      {l.photos.length > 0 ? (
        <View style={styles.photos}>
          {l.photos.map((p) => (
            <Image key={p.id} source={{ uri: p.url }} style={styles.photo} />
          ))}
        </View>
      ) : null}
      {l.description ? (
        <Text size={13} style={styles.desc}>
          {l.description}
        </Text>
      ) : null}
      {l.status !== 'active' ? (
        <Button
          label={t('admin.approve')}
          variant="smallPrimary"
          disabled={busy}
          style={styles.action}
          onPress={() => onDecide(true)}
        />
      ) : null}
      {l.status !== 'rejected' ? (
        <Button
          label={t('admin.reject')}
          variant="danger"
          height={40}
          disabled={busy}
          style={styles.action}
          onPress={() => onDecide(false)}
        />
      ) : null}
    </View>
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
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  name: { marginTop: 3, marginBottom: 4 },
  desc: { marginTop: 6, lineHeight: 19 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  photo: { width: 72, height: 72, borderRadius: 12, backgroundColor: colors.placeholder },
  action: { marginTop: 10 },
});
