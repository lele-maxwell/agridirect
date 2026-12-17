import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiAdminUser } from '../../api/types';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Text } from '../../components/Text';
import { formatDate } from '../../api/mapListing';
import { useLang } from '../../hooks/useFormat';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

const statusInk: Record<ApiAdminUser['account_status'], string> = {
  active: colors.primaryLightText,
  pending: colors.infoText,
  rejected: colors.danger,
  suspended: colors.danger,
};

// One person in the users list. A buyer is blocked, a seller suspended; both need a reason.
export function UserCard({
  user,
  busy,
  onChange,
}: {
  user: ApiAdminUser;
  busy: boolean;
  onChange: (suspend: boolean, reason?: string) => void;
}) {
  const { t } = useTranslation();
  const lang = useLang();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const buyer = user.role === 'buyer';
  const ready = reason.trim().length >= 3;
  return (
    <View style={styles.card}>
      <Text size={11} weight={700} muted tracking={0.04}>
        {t(`admin.users.role_${user.role}`).toUpperCase()}
      </Text>
      <Text size={16} weight={800} style={styles.name}>
        {user.display_name ?? user.full_name}
      </Text>
      <Text size={13} muted>
        {[user.display_name ? user.full_name : null, user.phone, user.town].filter(Boolean).join(' · ')}
      </Text>
      <Text size={13} muted>
        {t('admin.users.joined', { date: formatDate(user.created_at, lang) })} ·{' '}
        {t(buyer ? 'admin.users.requests' : 'admin.users.listings', { count: user.activity })}
      </Text>
      <Text size={13} weight={700} color={statusInk[user.account_status]} style={styles.status}>
        {t(`sell.account_${user.account_status}`)}
      </Text>
      {asking ? (
        <View style={styles.action}>
          <Field
            label={t(buyer ? 'admin.users.blockReason' : 'admin.users.suspendReason')}
            hint={t('admin.reasonHint')}
            value={reason}
            onChangeText={setReason}
            maxLength={300}
            multiline
          />
          <Button
            label={t(buyer ? 'admin.users.block' : 'admin.users.suspend')}
            variant="danger"
            height={40}
            disabled={busy || !ready}
            onPress={() => {
              onChange(true, reason.trim());
              setAsking(false);
              setReason('');
            }}
          />
          <Button
            label={t('admin.cancel')}
            variant="small"
            height={40}
            style={styles.action}
            onPress={() => setAsking(false)}
          />
        </View>
      ) : user.account_status === 'active' ? (
        <Button
          label={t(buyer ? 'admin.users.blockOpen' : 'admin.users.suspendOpen')}
          variant="danger"
          height={40}
          disabled={busy}
          style={styles.action}
          onPress={() => setAsking(true)}
        />
      ) : user.account_status === 'suspended' ? (
        <Button
          label={t(buyer ? 'admin.users.unblock' : 'admin.users.reactivate')}
          variant="smallPrimary"
          disabled={busy}
          style={styles.action}
          onPress={() => onChange(false)}
        />
      ) : null}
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
  status: { marginTop: 6 },
  action: { marginTop: 10 },
});
