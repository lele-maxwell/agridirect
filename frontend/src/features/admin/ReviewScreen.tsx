import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Page } from '../../components/Page';
import { SelectPill, type SelectOption } from '../../components/SelectPill';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useAuth } from '../../auth/AuthProvider';
import { useAdminSellers, useReview } from '../../hooks/useSeller';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { ComingSoon } from '../soon/ComingSoon';
import { ActivityPanel } from './ActivityPanel';
import { ListingQueue } from './ListingQueue';
import { OverviewPanel, type OverviewTarget } from './OverviewPanel';
import { ReportsPanel } from './ReportsPanel';
import { RequestsPanel } from './RequestsPanel';
import { StalePanel } from './StalePanel';
import { SellerRow } from './SellerRow';
import { UsersPanel } from './UsersPanel';

type Tab = 'pending' | 'active' | 'rejected';
type Section = 'overview' | 'sellers' | 'listings' | 'reports' | 'stale' | 'requests' | 'users' | 'activity';

// The admin's review queue: new sellers wait here before going public.
export function ReviewScreen() {
  const { t } = useTranslation();
  const auth = useAuth();
  const [tab, setTab] = useState<Tab>('pending');
  const [section, setSection] = useState<Section>('overview');
  // Set when a tile opens a list, so the list starts on the right filter.
  const [preset, setPreset] = useState<OverviewTarget | null>(null);
  const open = (target: OverviewTarget) => {
    setPreset(target);
    setSection(target.section);
    if (target.section === 'sellers') setTab('pending');
  };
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
    { value: 'overview', label: t('admin.overview.title') },
    { value: 'sellers', label: t('admin.sellers') },
    { value: 'listings', label: t('admin.listings') },
    { value: 'reports', label: t('admin.reports.title') },
    { value: 'stale', label: t('admin.stale.title') },
    { value: 'requests', label: t('admin.requests.title') },
    { value: 'users', label: t('admin.users.title') },
    { value: 'activity', label: t('admin.activity.title') },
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
          <SelectPill
            label={t('admin.section')}
            value={section}
            options={sections}
            onChange={(s) => {
              setPreset(null);
              setSection(s);
            }}
          />
        </View>
        {section === 'overview' ? <OverviewPanel onOpen={open} /> : null}
        {section === 'listings' ? (
          <ListingQueue initialTab={preset?.section === 'listings' ? preset.tab : undefined} />
        ) : null}
        {section === 'reports' ? <ReportsPanel /> : null}
        {section === 'stale' ? <StalePanel /> : null}
        {section === 'requests' ? <RequestsPanel /> : null}
        {section === 'users' ? (
          <UsersPanel initialKind={preset?.section === 'users' ? preset.kind : undefined} />
        ) : null}
        {section === 'activity' ? <ActivityPanel /> : null}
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
                onDecide={(decision, reason) => review.mutate({ id: s.id, decision, reason })}
              />
            ))}
          </>
        ) : null}
      </Wrap>
    </Page>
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
});
