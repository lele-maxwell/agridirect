import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Page } from '../../components/Page';
import { Sheet } from '../../components/Sheet';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useAuth } from '../../auth/AuthProvider';
import { useMe } from '../../hooks/useMe';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { ComingSoon } from '../soon/ComingSoon';

// The Sell tab: sign in for sellers, then a short account page. Registration and the seller's
// own listings come in the next steps.
export function SellScreen() {
  const { t } = useTranslation();
  const auth = useAuth();
  const me = useMe();
  const [confirming, setConfirming] = useState(false);

  if (!auth.available) return <ComingSoon />; // sign-in runs in the web app for now
  if (auth.status === 'loading')
    return (
      <Page>
        <View />
      </Page>
    );

  if (auth.status === 'signedOut') {
    return (
      <Page>
        <Wrap style={styles.wrap}>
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
        </Wrap>
      </Page>
    );
  }

  const profile = me.data?.profile ?? null;
  return (
    <Page>
      <Wrap style={styles.wrap}>
        <Text accessibilityRole="header" size={26} weight={800} style={styles.title}>
          {t('sell.account')}
        </Text>
        <View style={styles.card}>
          <Text size={13} muted>
            {t('sell.phone')}
          </Text>
          <Text size={17} weight={700}>
            {auth.user?.phone}
          </Text>
          <Text size={13} muted style={styles.gap}>
            {t('sell.status')}
          </Text>
          <Text size={15} weight={700} style={styles.statusText}>
            {profile ? t(`sell.account_${profile.account_status}`) : t('sell.noProfile')}
          </Text>
        </View>
        <Button label={t('sell.signOut')} variant="secondary" onPress={() => setConfirming(true)} />
      </Wrap>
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
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 28, paddingBottom: 32, maxWidth: 480 },
  title: { marginBottom: 6 },
  lead: { marginBottom: 22, lineHeight: 20 },
  failed: { color: colors.danger, marginBottom: 14 },
  note: { marginTop: 18, textAlign: 'center', lineHeight: 18 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    padding: 18,
    marginBottom: 18,
  },
  gap: { marginTop: 14 },
  statusText: { color: colors.primary },
  gapTop: { marginTop: 10 },
});
