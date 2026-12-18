import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ApiError } from '../../api/client';
import type { ApiStaleListing } from '../../api/types';
import { formatDate } from '../../api/mapListing';
import { Button } from '../../components/Button';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useLang } from '../../hooks/useFormat';
import { useRemind, useStaleListings } from '../../hooks/useStaleListings';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

function Row({ item, busy, onRemind }: { item: ApiStaleListing; busy: boolean; onRemind: () => void }) {
  const { t } = useTranslation();
  const lang = useLang();
  const reminded = item.reminded_days_ago;
  // Reminded in the last day: the button waits (the API refuses a second reminder too).
  const waiting = reminded === 0;
  return (
    <View style={styles.card}>
      <Text size={16} weight={800}>
        {item.title}
      </Text>
      <Text size={13} muted>
        {t('admin.stale.seller', { name: item.seller_name })}
      </Text>
      <Text size={13} weight={700} style={styles.warn}>
        {t('admin.stale.days', { count: item.days_since_confirmed })}
      </Text>
      <Text size={13} muted>
        {t('admin.stale.until', { date: formatDate(item.available_until, lang) })}
      </Text>
      {reminded !== null ? (
        <Text size={13} muted style={styles.line}>
          {reminded === 0 ? t('admin.stale.remindedToday') : t('admin.stale.reminded', { count: reminded })}
        </Text>
      ) : null}
      <Button
        label={t('admin.stale.remind')}
        variant="smallPrimary"
        disabled={busy || waiting}
        style={styles.action}
        onPress={onRemind}
      />
    </View>
  );
}

// Live listings nobody has confirmed for the reminder period, oldest first.
export function StalePanel() {
  const { t } = useTranslation();
  const stale = useStaleListings(true);
  const remind = useRemind();
  const failed = remind.error;
  return (
    <>
      <Text size={13} muted style={styles.hint}>
        {t('admin.stale.hint')}
      </Text>
      {stale.isPending ? <StateNotice kind="loading" /> : null}
      {stale.isError ? <StateNotice kind="error" onRetry={() => void stale.refetch()} /> : null}
      {failed ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t(
            failed instanceof ApiError && failed.code === 'reminded_recently'
              ? 'admin.stale.tooSoon'
              : 'admin.failed',
          )}
        </Text>
      ) : null}
      {stale.data?.length === 0 ? (
        <Text size={13} muted style={styles.empty}>
          {t('admin.stale.empty')}
        </Text>
      ) : null}
      {stale.data?.map((l) => (
        <Row key={l.id} item={l} busy={remind.isPending} onRemind={() => remind.mutate(l.id)} />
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
    padding: 16,
    marginBottom: 12,
  },
  warn: { color: colors.warning, marginTop: 6 },
  line: { marginTop: 4 },
  action: { marginTop: 10 },
  empty: {
    textAlign: 'center',
    padding: 22,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    borderRadius: radii.hero,
    backgroundColor: colors.white,
  },
  error: { color: colors.danger, marginBottom: 12 },
});
