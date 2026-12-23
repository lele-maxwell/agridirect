import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { Text } from '../../components/Text';
import { colors } from '../../theme/colors';

// What to know after picking photos: some did not work, or there were too many.
export function PhotoNotes({ failed, leftOut }: { failed: number; leftOut: number }) {
  const { t } = useTranslation();
  return (
    <>
      {leftOut > 0 ? (
        <Text size={13} weight={700} style={styles.leftOut}>
          {t('sell.photos.leftOut', { count: leftOut })}
        </Text>
      ) : null}
      {failed > 0 ? (
        <Text size={13} weight={700} style={styles.failed} accessibilityRole="alert">
          {t('sell.photos.failed', { count: failed })}
        </Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  leftOut: { color: colors.warning, marginTop: 8 },
  failed: { color: colors.danger, marginTop: 8 },
});
