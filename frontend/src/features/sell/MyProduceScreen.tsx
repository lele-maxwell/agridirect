import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiListingStatus } from '../../api/types';
import { Button } from '../../components/Button';
import { Chips } from '../../components/Chips';
import { Field } from '../../components/Field';
import { Page } from '../../components/Page';
import type { SelectOption } from '../../components/SelectPill';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useAuth } from '../../auth/AuthProvider';
import { useGo } from '../../hooks/useGo';
import { useMyListings, useOutboxSync } from '../../hooks/useMyListings';
import { useOnline } from '../../hooks/useOnline';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { ListingCard } from './ListingCard';
import { SellScreen } from './SellScreen';

type Show = 'all' | 'active' | 'pending_review' | 'draft' | 'paused' | 'ended';

const group: Record<ApiListingStatus, Show> = {
  active: 'active',
  pending_review: 'pending_review',
  draft: 'draft',
  rejected: 'draft', // changes needed: still being worked on
  paused: 'paused',
  sold: 'ended',
  expired: 'ended',
};

// All of the seller's produce, with a search box and filters.
export function MyProduceScreen() {
  const { t } = useTranslation();
  const auth = useAuth();
  const go = useGo();
  const online = useOnline();
  const signedIn = auth.status === 'signedIn';
  const mine = useMyListings(signedIn);
  useOutboxSync(signedIn, online);
  const [show, setShow] = useState<Show>('all');
  const [search, setSearch] = useState('');
  if (!signedIn) return <SellScreen />;

  const all = mine.data ?? [];
  const count = (s: Show) => (s === 'all' ? all.length : all.filter((l) => group[l.status] === s).length);
  const options: SelectOption<Show>[] = (
    ['all', 'active', 'pending_review', 'draft', 'paused', 'ended'] as const
  ).map((s) => ({ value: s, label: `${t(`sell.produce.filter_${s}`)} (${count(s)})` }));
  const q = search.trim().toLowerCase();
  const shown = all.filter(
    (l) => (show === 'all' || group[l.status] === show) && (q === '' || l.title.toLowerCase().includes(q)),
  );

  return (
    <Page>
      <Wrap style={styles.wrap}>
        <View style={styles.head}>
          <Text accessibilityRole="header" size={28} weight={800} tracking={-0.02}>
            {t('nav.myProduce')}
          </Text>
          <Button label={t('sell.listing.add')} variant="smallPrimary" onPress={() => go('/sell/new')} />
        </View>
        <Field
          label={t('sell.produce.search')}
          placeholder={t('sell.produce.searchHint')}
          value={search}
          onChangeText={setSearch}
          maxLength={60}
        />
        <View style={styles.chips}>
          <Chips label={t('sell.produce.filter')} value={show} options={options} onChange={setShow} />
        </View>
        {mine.isPending ? <StateNotice kind="loading" /> : null}
        {mine.isError && !mine.data ? <StateNotice kind="error" onRetry={() => void mine.refetch()} /> : null}
        {mine.data && shown.length === 0 ? (
          <Text size={14} muted style={styles.empty}>
            {t(all.length === 0 ? 'sell.listing.none' : 'sell.produce.noMatch')}
          </Text>
        ) : null}
        <View style={styles.grid}>
          {shown.map((l) => (
            <View key={l.id} style={styles.cell}>
              <ListingCard listing={l} />
            </View>
          ))}
        </View>
      </Wrap>
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 28, paddingBottom: 40 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },
  chips: { marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { flexGrow: 1, flexBasis: 420, maxWidth: '100%' },
  empty: {
    textAlign: 'center',
    padding: 22,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    borderRadius: radii.hero,
    backgroundColor: colors.white,
  },
});
