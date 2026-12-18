import { usePathname } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { normalizePhone } from '../../auth/phone';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Sheet } from '../../components/Sheet';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useSendReport } from '../../hooks/useReport';
import { useMe } from '../../hooks/useMe';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { keepPending, readPending } from '../contact/pending';
import { REPORT_REASONS } from './reasons';

const KNOWN = [
  'already_reported',
  'too_many_reports',
  'own_listing',
  'not_found',
  'forbidden',
  'name_needed',
  'phone_in_use',
];
const errorKey = (code: string) => `report.error.${KNOWN.includes(code) ? code : 'unknown'}`;

interface Props {
  visible: boolean;
  listingId: string;
  onClose: () => void;
}

// "Report this listing": pick a reason, then send. Before the first one the buyer confirms their
// phone, as before a Call; the reason picked is kept for the trip and the report carries on.
export function ReportSheet({ visible, listingId, onClose }: Props) {
  const { t } = useTranslation();
  const auth = useAuth();
  const me = useMe();
  const send = useSendReport();
  const pathname = usePathname();
  const waiting = readPending(pathname, 'report');
  const [picked, setReason] = useState<string | null>(null);
  const [typed, setName] = useState<string | null>(null);
  const [phoneText, setPhoneText] = useState('');
  const reason = picked ?? waiting?.reason ?? null;
  const name = typed ?? waiting?.name ?? '';
  const profile = me.data?.profile ?? null;
  const isAdmin = me.data?.roles.includes('admin') ?? false;

  let action;
  if (!auth.available) {
    action = <Text size={14}>{t('contact.webOnly')}</Text>;
  } else if (auth.status === 'loading' || (auth.status === 'signedIn' && me.isPending)) {
    action = <StateNotice kind="loading" />;
  } else if (auth.status === 'signedIn' && isAdmin) {
    action = <Text size={14}>{t('report.adminNo')}</Text>;
  } else if (auth.status === 'signedIn' && me.isError) {
    action = <StateNotice kind="error" onRetry={() => void me.refetch()} />;
  } else {
    const signedOut = auth.status === 'signedOut';
    const who = profile?.full_name ?? name.trim();
    action = (
      <>
        {profile ? (
          <Text size={13} muted style={styles.intro}>
            {t('contact.sendingAs', { name: profile.full_name, phone: me.data?.phone })}
          </Text>
        ) : (
          <>
            <Text size={14} style={styles.intro}>
              {t('report.before')}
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
          </>
        )}
        <Button
          label={t(signedOut ? 'contact.sendCode' : 'report.send')}
          height={54}
          disabled={send.isPending || !reason || who.length < 2 || (signedOut && !normalizePhone(phoneText))}
          onPress={() => {
            if (!reason) return;
            if (signedOut) {
              keepPending({ channel: 'report', reason, name: name.trim(), path: pathname });
              void auth.signIn(pathname, { offline: true, phone: normalizePhone(phoneText) ?? undefined });
              return;
            }
            send.mutate({ listingId, reason, buyerName: profile ? undefined : who });
          }}
        />
        {send.isError ? (
          <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
            {t(send.error instanceof ApiError ? errorKey(send.error.code) : 'report.error.unknown')}
          </Text>
        ) : null}
      </>
    );
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={t('report.title')}>
      {send.isSuccess ? (
        <>
          <Text size={15} weight={700} style={styles.intro}>
            {t('report.thanks')}
          </Text>
          <Button label={t('report.close')} variant="secondary" onPress={onClose} />
        </>
      ) : (
        <>
          <Text size={13} muted style={styles.intro}>
            {t('report.why')}
          </Text>
          {REPORT_REASONS.map((r) => (
            <Pressable
              key={r}
              accessibilityRole="radio"
              accessibilityState={{ selected: reason === r }}
              onPress={() => setReason(r)}
              style={[styles.reason, reason === r && styles.reasonOn]}
            >
              <Text size={15} weight={reason === r ? 700 : 500}>
                {t(`report.reason_${r}`)}
              </Text>
            </Pressable>
          ))}
          <Text size={13} style={styles.gap}>
            {' '}
          </Text>
          {action}
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  intro: { marginBottom: 12, lineHeight: 20 },
  gap: { height: 6 },
  error: { color: colors.danger, marginTop: 10 },
  reason: {
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    borderRadius: radii.hero,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
    backgroundColor: colors.white,
  },
  reasonOn: { borderColor: colors.primary },
});
