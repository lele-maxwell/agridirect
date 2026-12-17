import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { Button } from '../../components/Button';
import { Text } from '../../components/Text';
import { useAuth } from '../../auth/AuthProvider';
import { colors } from '../../theme/colors';

// Signed out: send the seller to Keycloak for their phone and code.
export function SignInPanel() {
  const { t } = useTranslation();
  const auth = useAuth();
  return (
    <>
      <Text accessibilityRole="header" size={26} weight={800} style={styles.title}>
        {t('sell.title')}
      </Text>
      <Text size={14} muted style={styles.lead}>
        {t('sell.lead')}
      </Text>
      {auth.failed ? (
        <Text size={13} weight={700} style={styles.failed} accessibilityRole="alert">
          {t('sell.failed')}
        </Text>
      ) : null}
      <Button label={t('sell.signIn')} onPress={() => void auth.signIn()} />
      <Text size={12} muted style={styles.note}>
        {t('sell.note')}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 6 },
  lead: { marginBottom: 22, lineHeight: 20 },
  failed: { color: colors.danger, marginBottom: 14 },
  note: { marginTop: 18, textAlign: 'center', lineHeight: 18 },
});
