import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiMyListing } from '../../api/types';
import { Text } from '../../components/Text';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { ListingStatus } from './ListingStatus';

// A listing that can no longer be edited (waiting for review, public, sold...).
export function ListingSummary({ listing }: { listing: ApiMyListing }) {
  const { t } = useTranslation();
  return (
    <View style={styles.card}>
      <Text size={18} weight={800}>
        {listing.title}
      </Text>
      <Text size={13} muted style={styles.line}>
        {t(`category.${listing.category}`)} ·{' '}
        {t(`unit.${listing.unit}`, { count: listing.quantity, n: listing.quantity })}
      </Text>
      <Text size={13} muted>
        {t('sell.listing.until')}: {listing.available_until}
      </Text>
      <ListingStatus status={listing.status} />
      <Text size={13} muted style={styles.line}>
        {t(`sell.listingHelp.${listing.status}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    padding: 16,
  },
  line: { marginTop: 4, marginBottom: 4, lineHeight: 18 },
});
