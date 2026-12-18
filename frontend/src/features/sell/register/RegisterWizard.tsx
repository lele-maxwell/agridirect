import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../../components/Button';
import { StateNotice } from '../../../components/StateNotice';
import { Text } from '../../../components/Text';
import { useAuth } from '../../../auth/AuthProvider';
import { normalizePhone } from '../../../auth/phone';
import { useLang } from '../../../hooks/useFormat';
import { useRegister } from '../../../hooks/useSeller';
import { colors } from '../../../theme/colors';
import {
  clearDraft,
  emptyDraft,
  markPhotosPending,
  readDraft,
  saveDraft,
  stepOk,
  stepsFor,
  toRegistration,
  type Draft,
} from './draft';
import { StepBar } from './StepBar';
import { AboutStep, KindStep, PapersStep, WhereStep } from './Steps';
import { SummaryStep } from './SummaryStep';

interface Props {
  signedIn: boolean;
  /** A number typed on the sign-in screen, to start with. */
  initialPhone?: string;
  /** Back from the first step (only when signed out). */
  onExit?: () => void;
}

// Seller registration, one small step at a time. Nothing goes to the server until the phone is
// verified: the answers wait on this device through the trip to the code page, then are sent.
export function RegisterWizard({ signedIn, initialPhone, onExit }: Props) {
  const { t } = useTranslation();
  const lang = useLang();
  const auth = useAuth();
  const register = useRegister();
  const [draft, setDraft] = useState<Draft>(() => readDraft() ?? emptyDraft(initialPhone));
  const [index, setIndex] = useState(0);
  const [tried, setTried] = useState(false);
  const sentOnce = useRef(false);

  const steps = stepsFor(draft.kind, signedIn);
  const step = steps[Math.min(index, steps.length - 1)];
  const update = (patch: Partial<Draft>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    saveDraft(next);
    setTried(false);
  };

  const send = () => {
    const registration = toRegistration(draft, lang);
    if (!registration) {
      update({ ready: false }); // something is missing: back to the questions
      setIndex(1);
      return;
    }
    register.mutate(registration, {
      onSuccess: () => {
        clearDraft();
        markPhotosPending();
      },
    });
  };

  // Back from the code page with the answers waiting: send them once.
  const resuming = signedIn && draft.ready;
  useEffect(() => {
    if (resuming && !sentOnce.current) {
      sentOnce.current = true;
      send();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resuming]);

  // Came back signed out (the code page was left): the answers stay, but nothing is sent by itself.
  useEffect(() => {
    if (!signedIn && draft.ready) {
      const next = { ...draft, ready: false };
      setDraft(next);
      saveDraft(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (resuming) {
    return (
      <>
        <Text accessibilityRole="header" size={22} weight={800} style={styles.title}>
          {t('sell.wizard.creating')}
        </Text>
        {register.isError ? (
          <>
            <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
              {t('sell.register.failed')}
            </Text>
            <Button label={t('sell.wizard.retry')} onPress={send} disabled={register.isPending} />
            <Button
              label={t('sell.wizard.editAnswers')}
              variant="secondary"
              style={styles.gap}
              onPress={() => {
                sentOnce.current = false;
                update({ ready: false });
                setIndex(1);
              }}
            />
          </>
        ) : (
          <StateNotice kind="loading" />
        )}
      </>
    );
  }

  const last = index === steps.length - 2; // the step before the photos
  const onNext = () => {
    if (!stepOk(step, draft, signedIn)) return setTried(true);
    setIndex(index + 1);
  };
  const onVerify = () => {
    const phone = normalizePhone(draft.phone);
    if (!phone) return setIndex(1);
    const next = { ...draft, ready: true };
    saveDraft(next); // kept through the trip to the code page
    void auth.signIn(undefined, { phone });
  };
  const back = index > 0 ? () => setIndex(index - 1) : signedIn ? undefined : onExit;

  return (
    <>
      <StepBar n={index + 1} total={steps.length} />
      {step === 'kind' ? <KindStep draft={draft} onChange={update} /> : null}
      {step === 'about' ? <AboutStep draft={draft} onChange={update} signedIn={signedIn} /> : null}
      {step === 'where' ? <WhereStep draft={draft} onChange={update} /> : null}
      {step === 'papers' ? <PapersStep draft={draft} onChange={update} /> : null}
      {step === 'verify' || step === 'send' ? <SummaryStep draft={draft} verify={step === 'verify'} /> : null}
      {tried ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t('sell.register.missing')}
        </Text>
      ) : null}
      {register.isError ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t('sell.register.failed')}
        </Text>
      ) : null}
      <Button
        label={t(
          last ? (step === 'verify' ? 'sell.wizard.verify' : 'sell.register.submit') : 'sell.wizard.next',
        )}
        disabled={register.isPending}
        onPress={last ? (step === 'verify' ? onVerify : send) : onNext}
      />
      {back ? (
        <View style={styles.gap}>
          <Button label={t('sell.wizard.back')} variant="secondary" onPress={back} />
        </View>
      ) : null}
      <Text size={12} muted style={styles.note}>
        {t('sell.register.note')}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 16 },
  error: { color: colors.danger, marginBottom: 12 },
  gap: { marginTop: 10 },
  note: { marginTop: 16, textAlign: 'center', lineHeight: 18 },
});
