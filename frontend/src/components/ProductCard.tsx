import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { usePrice } from '../hooks/useFormat';
import type { Listing } from '../features/listings/types';
import { colors } from '../theme/colors';
import { radii, shadows } from '../theme/tokens';
import { useBreakpoint } from '../theme/useBreakpoint';
import { VerifiedTick } from './Icon';
import { Photo } from './Photo';
import { Pill } from './Pill';
import { Text } from './Text';

export type CardLayout = 'default' | 'carousel' | 'shop';

interface ProductCardProps {
  listing: Listing;
  onPress: () => void;
  layout?: CardLayout; // carousel = phone-style card at any width; shop = 4:3 photo, no seller line
  style?: StyleProp<ViewStyle>;
}

// Photo, title, seller with check, price. Quantity, minimum order and dates show on web only.
export function ProductCard({ listing, onPress, layout = 'default', style }: ProductCardProps) {
  const { t } = useTranslation();
  const { isPhone } = useBreakpoint();
  const price = usePrice(listing);
  const compact = isPhone || layout === 'carousel';
  const shop = layout === 'shop';
  const titleSize = shop ? 15 : isPhone ? 13.5 : 16;
  const priceSize = shop ? 19 : isPhone ? 15 : 17;

  const priceRow = (
    <View style={styles.priceLeft}>
      {price ? (
        <>
          <Text size={priceSize} weight={800} color={colors.primary} tracking={shop ? -0.01 : undefined}>
            {price.amount}
          </Text>
          <Text size={shop ? 13 : 12} muted>
            {price.unit}
          </Text>
        </>
      ) : (
        <Text size={shop ? 15 : 14} weight={700} color={colors.primary}>
          {t('common.askSeller')}
        </Text>
      )}
    </View>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={listing.title}
      onPress={onPress}
      style={(state) => [
        styles.card,
        (state as { hovered?: boolean }).hovered ? ({ boxShadow: shadows.cardHover } as object) : null,
        style,
      ]}
    >
      <Photo source={listing.image} label={listing.title} aspectRatio={shop ? 4 / 3 : 1}>
        {shop || !listing.demo ? null : (
          <Pill color={colors.text} background="rgba(255,255,255,.94)" style={styles.demo}>
            {t('common.demo')}
          </Pill>
        )}
      </Photo>

      {shop ? (
        <View style={styles.shopBody}>
          <Text size={titleSize} weight={700}>
            {listing.title}
          </Text>
          <Text size={12} muted>
            {listing.seller.shortName}
          </Text>
          <View style={styles.shopPrice}>{priceRow}</View>
        </View>
      ) : (
        <View style={[styles.body, compact ? styles.bodyPhone : styles.bodyWeb]}>
          <View style={styles.titleRow}>
            <Text size={titleSize} weight={700} numberOfLines={1} style={styles.title}>
              {listing.title}
            </Text>
            {compact ? null : (
              <View style={styles.sellerWeb}>
                <Text
                  size={12}
                  weight={600}
                  color={colors.textSecondary}
                  numberOfLines={1}
                  style={styles.sellerText}
                >
                  {listing.seller.shortName}
                </Text>
                <VerifiedTick />
              </View>
            )}
          </View>
          {compact ? (
            <View style={styles.sellerPhone}>
              <Text size={12} muted numberOfLines={1} style={styles.sellerText}>
                {listing.seller.shortName}
              </Text>
              <VerifiedTick />
            </View>
          ) : null}
          <View style={styles.priceRow}>
            {priceRow}
            {compact ? null : (
              <Text size={12} muted numberOfLines={1} style={styles.place}>
                {listing.place}
              </Text>
            )}
          </View>
          {compact ? null : (
            <View style={styles.footer}>
              <Text size={12} color={colors.textSecondary}>
                {listing.qty} · {t('common.min')} {listing.min}
              </Text>
              <Text size={12} muted>
                {t('common.until')} {listing.until}
              </Text>
            </View>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.card,
    overflow: 'hidden',
    width: '100%',
    cursor: 'pointer',
  },
  demo: { position: 'absolute', top: 10, left: 10 },
  body: { gap: 3, width: '100%' },
  bodyPhone: { paddingTop: 10, paddingHorizontal: 12, paddingBottom: 12 },
  bodyWeb: { paddingTop: 14, paddingHorizontal: 16, paddingBottom: 16 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 },
  title: { flexShrink: 1, minWidth: 0 },
  sellerWeb: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '48%', flexShrink: 1 },
  sellerPhone: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sellerText: { flexShrink: 1 },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 10,
    marginTop: 3,
  },
  priceLeft: { flexDirection: 'row', alignItems: 'baseline', gap: 4, minWidth: 0 },
  place: { maxWidth: '48%', flexShrink: 1 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: 9,
    marginTop: 9,
  },
  shopBody: { padding: 12, gap: 4, width: '100%' },
  shopPrice: { marginTop: 4 },
});
