import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Grid } from '../../components/Grid';
import { Photo } from '../../components/Photo';
import { Text } from '../../components/Text';
import { useGo } from '../../hooks/useGo';
import { colors } from '../../theme/colors';
import { radii, shadows } from '../../theme/tokens';
import { useBreakpoint } from '../../theme/useBreakpoint';
import { categoryKeys } from '../listings/types';

// Round produce photos: 4 per row on a phone, all 8 in one row on web.
export function ShopByProduce() {
  const { t } = useTranslation();
  const go = useGo();
  const { isWeb } = useBreakpoint();
  return (
    <View>
      <View style={styles.head}>
        <Text accessibilityRole="header" size={19} weight={800} tracking={-0.01}>
          {t('shop.title')}
        </Text>
        <Pressable accessibilityRole="link" onPress={() => go('/produce')}>
          <Text size={13} weight={700} color={colors.primary}>
            {t('shop.seeAll')}
          </Text>
        </Pressable>
      </View>
      <Grid columns={isWeb ? 8 : 4} gap={isWeb ? 14 : 10}>
        {categoryKeys.map((key) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={t(`category.${key}`)}
            onPress={() => go(`/produce?category=${key}`)}
            style={styles.item}
          >
            <Photo
              label={t(`category.${key}`)}
              labelSize={10}
              aspectRatio={1}
              radius={radii.pill}
              style={styles.circle}
            />
            <Text size={13} weight={700}>
              {t(`category.${key}`)}
            </Text>
          </Pressable>
        ))}
      </Grid>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingTop: 26,
    paddingBottom: 12,
  },
  item: { alignItems: 'center', gap: 8, cursor: 'pointer' },
  circle: {
    width: '100%',
    maxWidth: 96,
    borderWidth: 3,
    borderColor: colors.white,
    boxShadow: shadows.circle,
  } as object,
});
