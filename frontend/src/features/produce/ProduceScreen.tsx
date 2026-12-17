import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Grid } from '../../components/Grid';
import { Page } from '../../components/Page';
import { StateNotice } from '../../components/StateNotice';
import { ProductCard } from '../../components/ProductCard';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useGo } from '../../hooks/useGo';
import { useListings } from '../../hooks/useListings';
import { useOnline } from '../../hooks/useOnline';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { useBreakpoint } from '../../theme/useBreakpoint';
import { sellerHits } from '../listings/sellerHits';
import { categoryKeys, noFilters, type CategoryKey, type ListingFilters } from '../listings/types';
import { ProduceFilters } from './ProduceFilters';
import { SellerHits } from './SellerHits';

// Produce search: search box, filters, sellers that match, then the grid of listings.
export function ProduceScreen() {
  const { t } = useTranslation();
  const go = useGo();
  const online = useOnline();
  const { isPhone, isWeb } = useBreakpoint();
  const params = useLocalSearchParams<{ category?: string }>();
  const fromLink = categoryKeys.find((k) => k === params.category) as CategoryKey | undefined;
  const [filters, setFilters] = useState<ListingFilters>({ ...noFilters, category: fromLink ?? 'all' });

  const { data, isPending, refetch } = useListings(filters, 100);
  const results = data ?? [];
  const sellers = sellerHits(results, filters.query);
  const label = t(online ? 'produce.results' : 'produce.resultsOffline', { count: results.length });

  return (
    <Page>
      <Wrap style={styles.wrap}>
        <Text
          accessibilityRole="header"
          size={isPhone ? 22 : 24}
          weight={isPhone ? 700 : 800}
          style={styles.title}
        >
          {t('produce.title')}
        </Text>
        <ProduceFilters filters={filters} onChange={setFilters} />
        <View style={styles.results}>
          <SellerHits sellers={sellers} onOpen={(s) => go(`/seller/${s.id}`)} />
          {sellers.length > 0 ? (
            <Text accessibilityRole="header" size={15} weight={800} style={styles.sectionTitle}>
              {t('produce.produceLabel')}
            </Text>
          ) : null}
          {data ? (
            <Text size={13} muted style={styles.count}>
              {label}
            </Text>
          ) : null}
          {!data ? (
            <StateNotice kind={isPending ? 'loading' : 'error'} onRetry={refetch} />
          ) : results.length === 0 ? (
            <View style={styles.empty}>
              <Text size={15} weight={700}>
                {t('produce.noMatch')}
              </Text>
              <Text size={13} muted style={styles.emptyText}>
                {t('produce.noMatchHelp')}
              </Text>
              <Button
                label={t('produce.clearFilters')}
                variant="small"
                onPress={() => setFilters(noFilters)}
              />
            </View>
          ) : (
            <Grid columns={isWeb ? 3 : 2} gap={isWeb ? 24 : 12}>
              {results.map((l) => (
                <ProductCard key={l.id} listing={l} onPress={() => go(`/listing/${l.id}`)} />
              ))}
            </Grid>
          )}
        </View>
      </Wrap>
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 20, paddingBottom: 28 },
  title: { marginBottom: 12 },
  results: { marginTop: 16 },
  sectionTitle: { marginBottom: 4 },
  count: { marginBottom: 10 },
  empty: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    borderRadius: radii.hero,
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  emptyText: { marginTop: 6, marginBottom: 14, textAlign: 'center' },
});
