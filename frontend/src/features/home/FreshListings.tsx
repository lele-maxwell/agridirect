import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useGo } from '../../hooks/useGo';
import { useListings } from '../../hooks/useListings';
import { colors } from '../../theme/colors';
import { noFilters } from '../listings/types';
import { FreshCarousel } from './FreshCarousel';

// The dark green band with the most recently updated listings.
export function FreshListings() {
  const { t } = useTranslation();
  const go = useGo();
  const { data: listings, isPending, refetch } = useListings(noFilters, 10);
  return (
    <View style={styles.band}>
      <Wrap>
        <View style={styles.head}>
          <View>
            <Text accessibilityRole="header" size={22} weight={800} tracking={-0.01} color={colors.white}>
              {t('fresh.title')}
            </Text>
            <Text size={13} color={colors.onDark} style={styles.sub}>
              {t('fresh.subtitle')}
            </Text>
          </View>
          <Button label={t('fresh.seeAll')} variant="outline" onPress={() => go('/produce')} />
        </View>
      </Wrap>
      {listings ? (
        <FreshCarousel listings={listings} onOpen={(l) => go(`/listing/${l.id}`)} />
      ) : (
        <Wrap>
          <StateNotice kind={isPending ? 'loading' : 'error'} onRetry={refetch} onDark />
        </Wrap>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  band: { backgroundColor: colors.primary, marginTop: 32, paddingTop: 30, paddingBottom: 34 },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 12,
    paddingBottom: 14,
  },
  sub: { marginTop: 3 },
});
