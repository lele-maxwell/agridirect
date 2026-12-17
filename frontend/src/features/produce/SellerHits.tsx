import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Card } from '../../components/Card';
import { Grid } from '../../components/Grid';
import { Text } from '../../components/Text';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { useBreakpoint } from '../../theme/useBreakpoint';
import type { ListingSeller } from '../listings/types';

export function SellerAvatar({
  seller,
  size = 44,
  fontSize = 15,
}: {
  seller: ListingSeller;
  size?: number;
  fontSize?: number;
}) {
  return (
    <View style={[styles.avatar, { width: size, height: size }]}>
      {seller.photoUrl ? (
        <Image
          source={{ uri: seller.photoUrl }}
          style={{ width: size, height: size }}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Text size={fontSize} weight={800} color={colors.white}>
          {seller.initials}
        </Text>
      )}
    </View>
  );
}

// Sellers whose name or town matches the search, shown above the produce.
export function SellerHits({
  sellers,
  onOpen,
}: {
  sellers: ListingSeller[];
  onOpen: (seller: ListingSeller) => void;
}) {
  const { t } = useTranslation();
  const { isWeb } = useBreakpoint();
  if (sellers.length === 0) return null;
  return (
    <View style={styles.block}>
      <Text accessibilityRole="header" size={15} weight={800} style={styles.title}>
        {t('produce.sellers')}
      </Text>
      <Grid columns={isWeb ? 2 : 1} gap={isWeb ? 14 : 10}>
        {sellers.map((s) => (
          <Pressable
            key={s.id}
            accessibilityRole="button"
            accessibilityLabel={s.shortName}
            onPress={() => onOpen(s)}
          >
            <Card style={styles.row}>
              <SellerAvatar seller={s} />
              <View style={styles.text}>
                <Text size={15} weight={700}>
                  {s.shortName}
                </Text>
                <Text size={12} muted style={styles.sub}>
                  {s.type} · {s.town}, {s.regionName}
                </Text>
              </View>
              <Text size={13} weight={700} color={colors.primary}>
                {t('produce.viewShop')}
              </Text>
            </Card>
          </Pressable>
        ))}
      </Grid>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { marginBottom: 18 },
  title: { marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  text: { flex: 1, minWidth: 0 },
  sub: { marginTop: 2 },
  avatar: {
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    overflow: 'hidden',
  },
});
