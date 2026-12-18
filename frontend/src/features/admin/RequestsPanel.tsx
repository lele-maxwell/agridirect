import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatAge } from '../../api/mapListing';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useAdminRequests } from '../../hooks/useAdminRequests';
import { useLang } from '../../hooks/useFormat';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { sentAt } from '../sell/requestTime';

// Who asked whom, about what, and when. Buyer phone numbers are for the team only.
export function RequestsPanel() {
  const { t } = useTranslation();
  const lang = useLang();
  const requests = useAdminRequests(true);
  return (
    <>
      <Text size={13} muted style={styles.hint}>
        {t('admin.requests.hint')}
      </Text>
      {requests.isPending ? <StateNotice kind="loading" /> : null}
      {requests.isError ? <StateNotice kind="error" onRetry={() => void requests.refetch()} /> : null}
      {requests.data?.length === 0 ? (
        <Text size={13} muted style={styles.empty}>
          {t('admin.requests.empty')}
        </Text>
      ) : null}
      {requests.data?.map((r) => (
        <View key={r.id} style={styles.card}>
          <Text size={16} weight={800}>
            {r.buyer_name}
          </Text>
          <Text size={13} muted>
            {r.buyer_phone}
          </Text>
          <Text size={14} style={styles.line}>
            {t(r.channel === 'call' ? 'admin.requests.called' : 'admin.requests.whatsapp', {
              seller: r.seller_name,
            })}
          </Text>
          <Text size={13} muted style={styles.line}>
            {r.listing_title ?? t('admin.requests.shopPage')} · {formatAge(sentAt(r.created_at), lang)}
          </Text>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  hint: { marginBottom: 12, lineHeight: 18 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  line: { marginTop: 3 },
  empty: {
    textAlign: 'center',
    padding: 22,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    borderRadius: radii.hero,
    backgroundColor: colors.white,
  },
});
