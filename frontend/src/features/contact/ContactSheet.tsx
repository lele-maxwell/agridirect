import { usePathname } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, StyleSheet } from 'react-native';

import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { normalizePhone } from '../../auth/phone';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Sheet } from '../../components/Sheet';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useContactRequest, type ContactTarget } from '../../hooks/useContact';
import { useMe } from '../../hooks/useMe';
import { linkFor, type Channel } from './links';
import { clearPending, keepPending, readPending } from './pending';

function open(url: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(url);
  else void Linking.openURL(url);
}

interface Props {
  channel: Channel | null;
  /** What the message is about (a listing's name), for the WhatsApp text. */
  subject: string;
  target: ContactTarget;
  onClose: () => void;
}

// "Before you contact the seller": name and code once, then Call or WhatsApp. Logging happens
// when the buyer presses the final button, and only then does the seller's number arrive.
export function ContactSheet({ channel: asked, subject, target, onClose }: Props) {
  // Keep showing the last choice while the sheet fades out.
  const [last, setLast] = useState<Channel>('call');
  if (asked && asked !== last) setLast(asked);
  const channel = asked;
  const shown = asked ?? last;
  const { t } = useTranslation();
  const auth = useAuth();
  const me = useMe();
  const send = useContactRequest();
  const [typed, setName] = useState<string | null>(null);
  const [phoneText, setPhoneText] = useState('');
  const profile = me.data?.profile ?? null;
  const isAdmin = me.data?.roles.includes('admin') ?? false;

  const pathname = usePathname();
  // Back from the code, the name typed before it is still there.
  const name = typed ?? readPending(pathname)?.name ?? '';

  let body: ReactNode;
  if (!auth.available) {
    body = <Text size={14}>{t('contact.webOnly')}</Text>;
  } else if (auth.status === 'loading' || (auth.status === 'signedIn' && me.isPending)) {
    body = <StateNotice kind="loading" />;
  } else if (auth.status === 'signedOut') {
    body = (
      <>
        <Text size={14} style={styles.intro}>
          {t('contact.before')}
        </Text>
        <Field label={t('contact.yourName')} value={name} onChangeText={setName} autoComplete="name" />
        <Field
          label={t('contact.phone')}
          value={phoneText}
          onChangeText={setPhoneText}
          keyboardType="phone-pad"
          autoComplete="tel"
          placeholder="+237 6XX XXX XXX"
          maxLength={20}
          hint={phoneText.trim() && !normalizePhone(phoneText) ? t('contact.phoneWrong') : undefined}
        />
        <Button
          label={t('contact.sendCode')}
          height={54}
          disabled={name.trim().length < 2 || !normalizePhone(phoneText)}
          onPress={() => {
            keepPending({ channel: channel ?? 'call', name: name.trim(), path: pathname });
            void auth.signIn(pathname, { offline: true, phone: normalizePhone(phoneText) ?? undefined });
          }}
        />
      </>
    );
  } else if (isAdmin) {
    body = <Text size={14}>{t('contact.adminNo')}</Text>;
  } else if (me.isError) {
    body = <StateNotice kind="error" onRetry={() => void me.refetch()} />;
  } else {
    const who = profile?.full_name ?? name.trim();
    body = (
      <>
        {profile ? (
          <Text size={13} muted style={styles.intro}>
            {t('contact.sendingAs', { name: profile.full_name, phone: me.data?.phone })}
          </Text>
        ) : (
          <>
            <Text size={14} style={styles.intro}>
              {t('contact.before')}
            </Text>
            <Field label={t('contact.yourName')} value={name} onChangeText={setName} autoComplete="name" />
          </>
        )}
        <Text size={13} muted style={styles.intro}>
          {t(shown === 'call' ? 'contact.callTip' : 'contact.whatsappTip')}
        </Text>
        <Button
          label={t(shown === 'call' ? 'contact.callNow' : 'contact.openWhatsapp')}
          height={54}
          disabled={send.isPending || who.length < 2}
          onPress={() =>
            channel &&
            send.mutate(
              { ...target, channel, buyerName: profile ? undefined : who },
              {
                onSuccess: (r) => {
                  clearPending();
                  onClose();
                  open(linkFor(channel, r.seller_phone, t('contact.waMessage', { title: subject })));
                },
              },
            )
          }
        />
        {send.isError ? (
          <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
            {t(send.error instanceof ApiError ? errorKey(send.error.code) : 'contact.error.unknown')}
          </Text>
        ) : null}
      </>
    );
  }

  return (
    <Sheet visible={channel !== null} onClose={onClose} title={t('contact.title')}>
      {body}
    </Sheet>
  );
}

const KNOWN = ['own_listing', 'too_many_requests', 'name_needed', 'phone_in_use', 'not_found', 'forbidden'];
const errorKey = (code: string) => `contact.error.${KNOWN.includes(code) ? code : 'unknown'}`;

const styles = StyleSheet.create({
  intro: { marginBottom: 14, lineHeight: 20 },
  error: { marginTop: 10 },
});
