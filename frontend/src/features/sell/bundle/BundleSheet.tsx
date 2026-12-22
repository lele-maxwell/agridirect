import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ApiError } from '../../../api/client';
import { Button } from '../../../components/Button';
import { Chips } from '../../../components/Chips';
import { Field } from '../../../components/Field';
import { Sheet } from '../../../components/Sheet';
import { Text } from '../../../components/Text';
import { WAITING, useBundleOffer, useBundlePurchase, useStartBundle } from '../../../hooks/useBundles';
import { colors } from '../../../theme/colors';
import { sentAt } from '../requestTime';
import { momoPhone } from './momoPhone';

type Channel = 'mtn' | 'orange';

// What the API said when it refused, as one of our own plain sentences.
function problemKey(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'payment_waiting') return 'waiting';
    if (error.code === 'phone_not_accepted' || error.code === 'invalid_phone') return 'phone';
    if (error.status === 503) return 'unavailable';
  }
  return 'failed';
}

// "More space": 5 more listings for 30 days, paid with MTN MoMo or Orange Money on the seller's phone.
export function BundleSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const offer = useBundleOffer(visible);
  const start = useStartBundle();
  const [channel, setChannel] = useState<Channel>('mtn');
  const [phone, setPhone] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [purchaseId, setPurchaseId] = useState<string | null>(null);
  const purchase = useBundlePurchase(purchaseId);

  const status = purchase.data?.status ?? (purchaseId ? 'pending' : null);
  const waiting = status !== null && WAITING.includes(status);
  const until = (iso: string | null) =>
    iso
      ? new Intl.DateTimeFormat(i18n.language === 'fr' ? 'fr-FR' : 'en-GB', {
          day: 'numeric',
          month: 'long',
        }).format(new Date(sentAt(iso)))
      : '';

  const close = () => {
    onClose();
    // A finished payment starts over next time; one still waiting is followed again.
    if (status && !waiting) {
      setPurchaseId(null);
      setProblem(null);
    }
  };

  const pay = () => {
    const number = momoPhone(phone);
    if (!number) return setProblem('phone');
    setProblem(null);
    start.mutate(
      { channel, phone: number },
      { onSuccess: (p) => setPurchaseId(p.id), onError: (e) => setProblem(problemKey(e)) },
    );
  };

  const price = offer.data?.price ?? 0;
  const money = (n: number) =>
    `${new Intl.NumberFormat(i18n.language === 'fr' ? 'fr-FR' : 'en-GB').format(n)} XAF`;

  let body;
  if (status === 'paid' && purchase.data) {
    body = (
      <>
        <Text size={16} weight={800}>
          {t('sell.bundle.done', { slots: purchase.data.slots })}
        </Text>
        <Text size={14} muted style={styles.line}>
          {t('sell.bundle.until', { date: until(purchase.data.ends_at) })}
        </Text>
        <Button label={t('sell.bundle.ok')} onPress={close} style={styles.button} />
      </>
    );
  } else if (waiting) {
    body = (
      <>
        <Text size={16} weight={800}>
          {t('sell.bundle.checkPhone')}
        </Text>
        <Text size={14} muted style={styles.line}>
          {t('sell.bundle.checkPhoneHelp', { price: money(price) })}
        </Text>
        <Text size={13} muted style={styles.line}>
          {t('sell.bundle.canClose')}
        </Text>
        <Button label={t('sell.bundle.close')} variant="secondary" onPress={close} style={styles.button} />
      </>
    );
  } else if (status === 'failed' || status === 'expired') {
    body = (
      <>
        <Text size={16} weight={800} color={colors.danger}>
          {t('sell.bundle.notApproved')}
        </Text>
        <Button label={t('sell.bundle.tryAgain')} onPress={() => setPurchaseId(null)} style={styles.button} />
      </>
    );
  } else if (offer.data && !offer.data.available) {
    body = <Text size={14}>{t('sell.bundle.problem_unavailable')}</Text>;
  } else {
    body = (
      <>
        <Text size={16} weight={800}>
          {t('sell.bundle.offer', { slots: offer.data?.slots ?? '', days: offer.data?.days ?? '' })}
        </Text>
        <Text size={15} weight={800} style={styles.line}>
          {money(price)}
        </Text>
        <View style={styles.chips}>
          <Chips
            label={t('sell.bundle.operator')}
            value={channel}
            options={[
              { value: 'mtn', label: 'MTN MoMo' },
              { value: 'orange', label: 'Orange Money' },
            ]}
            onChange={setChannel}
          />
        </View>
        <Field
          label={t('sell.bundle.phone')}
          hint={t('sell.bundle.phoneHint')}
          keyboardType="numeric"
          value={phone}
          onChangeText={setPhone}
          maxLength={18}
        />
        {problem ? (
          <Text size={13} weight={700} color={colors.danger} style={styles.line} accessibilityRole="alert">
            {t(`sell.bundle.problem_${problem}`)}
          </Text>
        ) : null}
        <Button
          label={t('sell.bundle.pay', { price: money(price) })}
          disabled={!offer.data || start.isPending}
          onPress={pay}
          style={styles.button}
        />
      </>
    );
  }

  return (
    <Sheet visible={visible} onClose={close} title={t('sell.bundle.title')}>
      {body}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  line: { marginTop: 8 },
  chips: { marginTop: 14, marginBottom: 16 },
  button: { marginTop: 16 },
});
