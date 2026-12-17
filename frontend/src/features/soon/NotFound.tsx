import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Page } from '../../components/Page';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useGo } from '../../hooks/useGo';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

// A listing or seller that does not exist (or is not public).
export function NotFound({ message }: { message: string }) {
  const { t } = useTranslation();
  const go = useGo();
  return (
    <Page>
      <Wrap style={styles.wrap}>
        <View style={styles.box}>
          <Text size={15} weight={700}>
            {message}
          </Text>
          <Button
            label={t('nav.produce')}
            variant="small"
            onPress={() => go('/produce')}
            style={styles.button}
          />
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
  button: { marginTop: 14 },
});
