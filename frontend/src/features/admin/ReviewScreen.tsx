import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Page } from '../../components/Page';
import { SelectPill, type SelectOption } from '../../components/SelectPill';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import type { ApiSellerReview } from '../../api/types';
import { useAuth } from '../../auth/AuthProvider';
import { useAdminSellers, useReview } from '../../hooks/useSeller';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { ComingSoon } from '../soon/ComingSoon';
import { ListingQueue } from './ListingQueue';

type Tab = 'pending' | 'active' | 'rejected';
type Section = 'sellers' | 'listings';

// The admin's review queue: new sellers wait here before going public.
export function ReviewScreen() {
  const { t } = useTranslation();
  const auth = useAuth();
  const [tab, setTab] = useState<Tab>('pending');
  const [section, setSection] = useState<Section>('sellers');
  const isAdmin = auth.status === 'signedIn' && (auth.user?.roles.includes('admin') ?? false);
  const sellers = useAdminSellers(tab, isAdmin && section === 'sellers');
  const review = useReview();

  if (!auth.available) return <ComingSoon />;
  if (auth.status === 'loading')
    return (
      <Page>
        <View />
      </Page>
    );
  // The API checks the role again on every call; this only hides the page from everyone else.
  if (!isAdmin) {
    return (
      <Page>
        <Wrap style={styles.wrap}>
          <Text size={15} weight={700}>
            {t('admin.forbidden')}
          </Text>
        </Wrap>
      </Page>
    );
  }

  const tabs: SelectOption<Tab>[] = (['pending', 'active', 'rejected'] as const).map((v) => ({
    value: v,
    label: t(`admin.tab_${v}`),
  }));

  const sections: SelectOption<Section>[] = [
    { value: 'sellers', label: t('admin.sellers') },
    { value: 'listings', label: t('admin.listings') },
  ];

  return (
    <Page>
      <Wrap style={styles.wrap}>
        <Text accessibilityRole="header" size={24} weight={800}>
          {t('admin.title')}
        </Text>
        <Text size={13} muted style={styles.lead}>
          {t('admin.lead')}
        </Text>
        <View style={styles.tabs}>
          <SelectPill label={t('admin.section')} value={section} options={sections} onChange={setSection} />
        </View>
        {section === 'listings' ? <ListingQueue /> : null}
        {section === 'sellers' ? (
          <>
            <View style={styles.tabs}>
              <SelectPill label={t('admin.tabs')} value={tab} options={tabs} onChange={setTab} />
            </View>
            {sellers.isPending ? <StateNotice kind="loading" /> : null}
            {sellers.isError ? <StateNotice kind="error" onRetry={() => void sellers.refetch()} /> : null}
            {review.isError ? (
              <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
                {t('admin.failed')}
              </Text>
            ) : null}
            {sellers.data?.length === 0 ? (
              <Text size={13} muted style={styles.empty}>
                {t('admin.empty')}
              </Text>
            ) : null}
            {sellers.data?.map((s) => (
              <SellerRow
                key={s.id}
                seller={s}
                busy={review.isPending}
                onDecide={(approve) => review.mutate({ id: s.id, approve })}
              />
            ))}
          </>
        ) : null}
      </Wrap>
    </Page>
  );
}

function SellerRow({
  seller,
  busy,
  onDecide,
}: {
  seller: ApiSellerReview;
  busy: boolean;
  onDecide: (approve: boolean) => void;
}) {
  const { t } = useTranslation();
  const place = [seller.town, seller.region ? t(`region.${seller.region.replace('-', '')}`) : null]
    .filter(Boolean)
    .join(', ');
  return (
    <View style={styles.card}>
      <Text size={11} weight={700} muted tracking={0.04}>
        {t(`sell.register.${seller.kind}`).toUpperCase()}
      </Text>
      <Text size={16} weight={800} style={styles.name}>
        {seller.display_name}
      </Text>
      <Text size={13} muted>
        {seller.full_name} · {seller.phone}
      </Text>
      <Text size={13} muted>
        {place}
      </Text>
      {seller.account_status !== 'active' ? (
        <Button
          label={t('admin.approve')}
          variant="smallPrimary"
          disabled={busy}
          style={styles.action}
          onPress={() => onDecide(true)}
        />
      ) : null}
      {seller.account_status !== 'rejected' ? (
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
  wrap: { paddingTop: 24, paddingBottom: 32, maxWidth: 640 },
  lead: { marginTop: 4, marginBottom: 14 },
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
  action: { marginTop: 10 },
});
