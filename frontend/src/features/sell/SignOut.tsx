import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { Button } from '../../components/Button';
import { Sheet } from '../../components/Sheet';
import { Text } from '../../components/Text';
import { useAuth } from '../../auth/AuthProvider';

// Log out, after asking.
export function SignOut() {
  const { t } = useTranslation();
  const auth = useAuth();
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <Button label={t('sell.signOut')} variant="secondary" onPress={() => setConfirming(true)} />
      <Sheet visible={confirming} onClose={() => setConfirming(false)} title={t('sell.signOutTitle')}>
        <Text size={14} muted style={styles.lead}>
          {t('sell.signOutText')}
        </Text>
        <Button label={t('sell.signOut')} variant="danger" onPress={auth.signOut} />
        <Button
          label={t('sell.stay')}
          variant="secondary"
          style={styles.gapTop}
          onPress={() => setConfirming(false)}
        />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  lead: { marginBottom: 18, lineHeight: 20 },
  gapTop: { marginTop: 10 },
});
