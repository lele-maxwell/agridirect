import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Text } from '../../components/Text';
import { useGo } from '../../hooks/useGo';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

// "Are you a farmer or cooperative?": the green call to start selling.
export function SellerBand() {
  const { t } = useTranslation();
  const go = useGo();
  return (
    <View style={styles.band}>
      <View style={styles.text}>
        <Text size={20} weight={800} color={colors.white}>
          {t('band.title')}
        </Text>
        <Text size={14} color={colors.primaryLight} line={1.5} style={styles.sub}>
          {t('band.text')}
        </Text>
      </View>
      <Button
        label={t('band.button')}
        variant="light"
        height={48}
        size={15}
        onPress={() => go('/sell')}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    marginTop: 32,
    marginBottom: 28,
    backgroundColor: colors.primary,
    borderRadius: radii.band,
    padding: 24,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  text: { flexGrow: 1, flexBasis: 280 },
  sub: { marginTop: 6 },
  button: { paddingHorizontal: 24, alignSelf: 'auto' },
});
