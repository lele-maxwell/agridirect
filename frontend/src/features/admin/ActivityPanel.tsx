import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useActivity } from '../../hooks/useAdminUsers';
import { formatDate } from '../../api/mapListing';
import { useLang } from '../../hooks/useFormat';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

// Every admin decision, newest first: who, what, on whom, why, when.
export function ActivityPanel() {
  const { t } = useTranslation();
  const lang = useLang();
  const log = useActivity(true);
  return (
    <>
      {log.isPending ? <StateNotice kind="loading" /> : null}
      {log.isError ? <StateNotice kind="error" onRetry={() => void log.refetch()} /> : null}
      {log.data?.length === 0 ? (
        <Text size={13} muted style={styles.empty}>
          {t('admin.activity.empty')}
        </Text>
      ) : null}
      {log.data?.map((a) => (
        <View key={a.id} style={styles.card}>
          <Text size={15} weight={800}>
            {t(`admin.activity.action_${a.action}`, { defaultValue: a.action })}
          </Text>
          <Text size={14} style={styles.line}>
            {a.entity_name ?? t('admin.activity.deleted')}
          </Text>
          {a.detail ? (
            <Text size={13} style={styles.line}>
              {t('admin.activity.reason', { reason: a.detail })}
            </Text>
          ) : null}
          <Text size={12} muted style={styles.line}>
            {t('admin.activity.by', { phone: a.actor_phone, date: formatDate(a.created_at, lang) })}
          </Text>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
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
