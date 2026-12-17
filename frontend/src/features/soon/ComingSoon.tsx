import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Page } from '../../components/Page';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useGo } from '../../hooks/useGo';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

// Placeholder for the parts of the app that are not built yet (prices, selling, My list, alerts, help).
export function ComingSoon() {
  const { t } = useTranslation();
  const go = useGo();
  return (
    <Page>
      <Wrap style={styles.wrap}>
        <View style={styles.box}>
          <Text accessibilityRole="header" size={15} weight={700}>
            {t('soon.title')}
          </Text>
          <Text size={13} muted style={styles.text}>
            {t('soon.text')}
          </Text>
          <Button label={t('nav.produce')} variant="small" onPress={() => go('/produce')} />
        </View>
      </Wrap>
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 24 },
  box: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    borderRadius: radii.hero,
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  text: { marginTop: 6, marginBottom: 14, textAlign: 'center' },
});
