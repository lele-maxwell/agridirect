import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiAdminUser } from '../../api/types';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';

// Suspend or reactivate (a seller) or block or unblock (a buyer). Suspending needs a reason.
export function UserActions({
  user,
  busy,
  onChange,
}: {
  user: ApiAdminUser;
  busy: boolean;
  onChange: (suspend: boolean, reason?: string) => void;
}) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const buyer = user.role === 'buyer';
  const ready = reason.trim().length >= 3;
  return (
    <>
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
    </>
  );
}

const styles = StyleSheet.create({
  action: { marginTop: 10 },
});
