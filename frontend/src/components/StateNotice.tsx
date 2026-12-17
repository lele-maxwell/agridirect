import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { colors } from '../theme/colors';
import { radii } from '../theme/tokens';
import { Button } from './Button';
import { Text } from './Text';

// Shown instead of a list while it loads, or when it could not be loaded.
export function StateNotice({
  kind,
  onRetry,
  onDark,
}: {
  kind: 'loading' | 'error';
  onRetry?: () => void;
  onDark?: boolean;
}) {
  const { t } = useTranslation();
  const ink = onDark ? colors.white : colors.text;
  return (
    <View
      accessibilityRole={kind === 'error' ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
      style={[styles.box, onDark && styles.boxDark]}
    >
      <Text size={14} weight={kind === 'error' ? 700 : 500} color={ink} align="center">
        {t(kind === 'error' ? 'state.error' : 'state.loading')}
      </Text>
      {kind === 'error' && onRetry ? (
        <Button
          label={t('state.retry')}
          variant={onDark ? 'outline' : 'small'}
          onPress={onRetry}
          style={styles.button}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    borderRadius: radii.hero,
    paddingVertical: 28,
    paddingHorizontal: 20,
  },
  boxDark: { backgroundColor: 'transparent', borderColor: 'rgba(255,255,255,.35)' },
  button: { marginTop: 12 },
});
