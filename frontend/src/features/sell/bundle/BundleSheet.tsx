import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions } from 'react-native';

import { ApiError } from '../../../api/client';
import { Sheet } from '../../../components/Sheet';
import { StateNotice } from '../../../components/StateNotice';
import { Text } from '../../../components/Text';
import { WAITING, useBundleOffer, useBundlePurchase, useStartBundle } from '../../../hooks/useBundles';
import { BundleForm } from './BundleForm';
import { BundleStatus } from './BundleStatus';
import { dayMonth, money } from './format';
import { momoPhone } from './momoPhone';
import type { Operator } from './operators';

// What the API said when it refused, as one of our own plain sentences.
function problemKey(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'payment_waiting') return 'waiting';
    if (error.code === 'price_changed') return 'price';
    if (error.code === 'phone_not_accepted' || error.code === 'invalid_phone') return 'phone';
    if (error.status === 503) return 'unavailable';
  }
  return 'failed';
}

// "Get more space": pick a pack, the operator and the number, then pay on the phone.
export function BundleSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { height } = useWindowDimensions();
  const offer = useBundleOffer(visible);
  const start = useStartBundle();
  const [picked, setPicked] = useState(1); // the second pack, unless the seller picks another
  const [operator, setOperator] = useState<Operator>('mtn');
  const [phone, setPhone] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [purchaseId, setPurchaseId] = useState<string | null>(null);
  const purchase = useBundlePurchase(purchaseId);

  const status = purchase.data?.status ?? (purchaseId ? 'pending' : null);
  const waiting = status !== null && WAITING.includes(status);
  const pack = offer.data?.packs[picked] ?? { slots: 0, price: 0 };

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
      { channel: operator, phone: number, ...pack },
      {
        onSuccess: (p) => setPurchaseId(p.id),
        onError: (e) => {
          const key = problemKey(e);
          setProblem(key);
          if (key === 'price') void offer.refetch(); // the team changed the packs: show the new ones
        },
      },
    );
  };

  let body;
  if (status === 'paid' && purchase.data) {
    body = (
      <BundleStatus
        kind="paid"
        operator={operator}
        total={money(purchase.data.amount, lang)}
        spaces={purchase.data.slots}
        until={dayMonth(purchase.data.ends_at, lang)}
        onClose={close}
        onRetry={close}
      />
    );
  } else if (waiting) {
    body = (
      <BundleStatus
        kind="waiting"
        operator={operator}
        total={money(purchase.data?.amount ?? pack.price, lang)}
        spaces={pack.slots}
        until=""
        onClose={close}
        onRetry={close}
      />
    );
  } else if (status === 'failed' || status === 'expired') {
    body = (
      <BundleStatus
        kind="failed"
        operator={operator}
        total=""
        spaces={pack.slots}
        until=""
        onClose={close}
        onRetry={() => setPurchaseId(null)}
      />
    );
  } else if (offer.isPending) {
    body = <StateNotice kind="loading" />;
  } else if (offer.isError || !offer.data) {
    body = <StateNotice kind="error" onRetry={() => void offer.refetch()} />;
  } else if (!offer.data.available) {
    body = <Text size={14}>{t('sell.bundle.problem_unavailable')}</Text>;
  } else {
    body = (
      <BundleForm
        offer={offer.data}
        lang={lang}
        picked={picked}
        onPick={setPicked}
        operator={operator}
        onOperator={setOperator}
        phone={phone}
        onPhone={setPhone}
        problem={problem}
        busy={start.isPending}
        onPay={pay}
      />
    );
  }

  return (
    <Sheet visible={visible} onClose={close} title={t('sell.bundle.title')}>
      <ScrollView style={{ maxHeight: height * 0.78 }} contentContainerStyle={styles.content}>
        {body}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({ content: { paddingBottom: 4 } });
