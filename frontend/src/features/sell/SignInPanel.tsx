import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Icon } from '../../components/Icon';
import { Text } from '../../components/Text';
import { useAuth } from '../../auth/AuthProvider';
import { normalizePhone } from '../../auth/phone';
import { useGoBack } from '../../hooks/useGo';
import { colors } from '../../theme/colors';

// Seller sign in, as in the prototype. The phone is typed here and handed to the sign-in, which
// sends the code at once. Registering is the same trip: a phone with no profile goes on to the form.
export function SignInPanel() {
  const { t } = useTranslation();
  const auth = useAuth();
  const back = useGoBack('/');
  const [typed, setTyped] = useState('');
  const [wrong, setWrong] = useState(false);
  const phone = normalizePhone(typed);

  const signIn = () => {
    if (!phone) return setWrong(true);
    void auth.signIn(undefined, { phone });
  };
  const register = () => {
    // A number typed so far is used; with none, the sign-in page asks for it.
    if (typed.trim() && !phone) return setWrong(true);
    void auth.signIn(undefined, phone ? { phone } : undefined);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        onPress={back}
        style={styles.back}
      >
        <Icon name="chevronLeft" size={16} strokeWidth={2.2} />
      </Pressable>
      <Text accessibilityRole="header" size={24} weight={800} style={styles.title}>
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
      <Field
        label={t('sell.phone')}
        value={typed}
        onChangeText={(v) => {
          setTyped(v);
          setWrong(false);
        }}
        keyboardType="phone-pad"
        autoComplete="tel"
        placeholder="+237 6XX XXX XXX"
        maxLength={20}
      />
      {wrong ? (
        <Text size={13} weight={700} style={styles.failed} accessibilityRole="alert">
          {t('sell.phoneWrong')}
        </Text>
      ) : null}
      <Text size={12} muted style={styles.hint}>
        {t('sell.codeHint')}
      </Text>
      <Button label={t('sell.signInButton')} onPress={signIn} />
      <View style={styles.gap}>
        <Button label={t('sell.registerButton')} variant="outline" onPress={register} />
      </View>
      <Text size={12} muted style={styles.note}>
        {t('sell.note')}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.softFill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: { marginBottom: 6 },
  lead: { marginBottom: 22, lineHeight: 20 },
  failed: { color: colors.danger, marginBottom: 12 },
  hint: { marginTop: -6, marginBottom: 16, lineHeight: 17 },
  gap: { marginTop: 12 },
  note: { marginTop: 18, textAlign: 'center', lineHeight: 18 },
});
