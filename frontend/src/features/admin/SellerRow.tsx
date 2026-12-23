import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiSellerReview } from '../../api/types';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Text } from '../../components/Text';
import type { Decision } from '../../hooks/useSeller';
import { colors } from '../../theme/colors';
import { CoopDetails } from './CoopDetails';
import { radii } from '../../theme/tokens';

// One seller in the review queue. Ask for changes and Reject need a reason the seller will read.
export function SellerRow({
  seller,
  busy,
  onDecide,
}: {
  seller: ApiSellerReview;
  busy: boolean;
  onDecide: (decision: Decision, reason?: string) => void;
}) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState<'changes' | 'reject' | null>(null);
  const [reason, setReason] = useState('');
  const place = [seller.town, seller.region ? t(`region.${seller.region.replace('-', '')}`) : null]
    .filter(Boolean)
    .join(', ');
  const ready = reason.trim().length >= 3;
  const send = () => {
    if (!asking || !ready) return;
    onDecide(asking, reason.trim());
    setAsking(null);
    setReason('');
  };
  return (
    <View style={styles.card}>
      <Text size={11} weight={700} muted tracking={0.04}>
        {t(`sell.register.${seller.kind}`).toUpperCase()}
      </Text>
      <Text size={16} weight={800} style={styles.name}>
        {seller.display_name}
      </Text>
      <Text size={13} muted>
        {seller.full_name} · {seller.phone}
      </Text>
      <Text size={13} muted>
        {place}
      </Text>
      <CoopDetails seller={seller} />
      {seller.review_note ? (
        <Text size={13} style={styles.note}>
          {t('admin.lastReason', { reason: seller.review_note })}
        </Text>
      ) : null}
      {asking ? (
        <View style={styles.action}>
          <Field
            label={t(asking === 'changes' ? 'admin.changesReason' : 'admin.rejectReason')}
            hint={t('admin.reasonHint')}
            value={reason}
            onChangeText={setReason}
            maxLength={300}
            multiline
          />
          <Button
            label={t(asking === 'changes' ? 'admin.sendChanges' : 'admin.sendReject')}
            variant={asking === 'changes' ? 'smallPrimary' : 'danger'}
            height={40}
            disabled={busy || !ready}
            onPress={send}
          />
          <Button
            label={t('admin.cancel')}
            variant="small"
            height={40}
            style={styles.action}
            onPress={() => setAsking(null)}
          />
        </View>
      ) : (
        <View style={styles.actions}>
          {seller.account_status !== 'active' ? (
            <Button
              label={t('admin.approve')}
              variant="smallPrimary"
              height={44}
              size={14}
              disabled={busy}
              style={styles.decide}
              onPress={() => onDecide('approve')}
            />
          ) : null}
          {seller.account_status === 'pending' ? (
            <Button
              label={t('admin.askChanges')}
              variant="small"
              height={44}
              size={14}
              disabled={busy}
              style={styles.decide}
              onPress={() => setAsking('changes')}
            />
          ) : null}
          {seller.account_status !== 'rejected' ? (
            <Button
              label={t('admin.reject')}
              variant="danger"
              height={44}
              size={14}
              disabled={busy}
              style={styles.decide}
              onPress={() => setAsking('reject')}
            />
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  name: { marginTop: 3, marginBottom: 4 },
  note: { marginTop: 8, color: colors.warning },
  action: { marginTop: 10 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  decide: { flexGrow: 1 },
});
