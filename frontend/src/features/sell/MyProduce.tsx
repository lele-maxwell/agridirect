import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { StateNotice } from '../../components/StateNotice';
import { Icon } from '../../components/Icon';
import { Text } from '../../components/Text';
import { useGo } from '../../hooks/useGo';
import { useMyListings, useMyRequests, useOutboxSync, useQuota } from '../../hooks/useMyListings';
import { useOnline } from '../../hooks/useOnline';
import { useQueued } from './outbox/queue';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { ListingActions } from './ListingActions';
import { thisWeek } from './requestTime';
import { ListingStatus } from './ListingStatus';

// An approved seller's produce: a big Add button and their listings.
export function MyProduce() {
  const { t } = useTranslation();
  const go = useGo();
  const mine = useMyListings(true);
  const quota = useQuota(true);
  const requests = useMyRequests(true);
  const online = useOnline();
  const waiting = useQueued();
  useOutboxSync(true, online);
  return (
    <View style={styles.box}>
      <Button label={t('sell.listing.add')} height={64} size={18} onPress={() => go('/sell/new')} />
      {quota.data ? (
        <Text size={13} weight={700} style={quota.data.left === 0 ? styles.full : styles.spaces}>
          {t(quota.data.left === 0 ? 'sell.quota.none' : 'sell.quota.left', {
            left: quota.data.left,
            limit: quota.data.limit,
          })}
        </Text>
      ) : null}
      {requests.data ? (
        <Pressable accessibilityRole="button" onPress={() => go('/sell/requests')} style={styles.requests}>
          <Text size={15} weight={800}>
            {t('sell.requests.title')}
          </Text>
          <Text size={13} muted>
            {requests.data.length === 0
              ? t('sell.requests.none')
              : t('sell.requests.week', { count: thisWeek(requests.data.map((r) => r.created_at)) })}
          </Text>
        </Pressable>
      ) : null}
      <Text size={19} weight={800} style={styles.heading}>
        {t('sell.listing.mine')}
      </Text>
      {waiting.length > 0 ? (
        <View style={styles.waiting}>
          <Text size={13} weight={800}>
            {t('sell.outbox.title', { count: waiting.length })}
          </Text>
          {waiting.map((o) => (
            <Text key={o.id} size={14} style={styles.waitingRow}>
              {o.kind === 'saveListing' ? o.input.title : t('sell.outbox.photo')}
            </Text>
          ))}
          <Text size={12} muted style={styles.waitingRow}>
            {t(online ? 'sell.outbox.sending' : 'sell.outbox.offline')}
          </Text>
        </View>
      ) : null}
      {mine.isPending ? <StateNotice kind="loading" /> : null}
      {mine.isError && !mine.data ? <StateNotice kind="error" onRetry={() => void mine.refetch()} /> : null}
      {mine.data?.length === 0 ? (
        <Text size={14} muted>
          {t('sell.listing.none')}
        </Text>
      ) : null}
      <View style={styles.grid}>
        {mine.data?.map((l) => (
          <View key={l.id} style={styles.card}>
            <Pressable accessibilityRole="button" onPress={() => go(`/sell/${l.id}`)} style={styles.top}>
              {l.photos[0] ? (
                <Image
                  source={{ uri: l.photos[0].url }}
                  style={styles.thumb}
                  accessibilityIgnoresInvertColors
                />
              ) : (
                <View style={styles.thumb} />
              )}
              <View style={styles.info}>
                <Text size={17} weight={700}>
                  {l.title}
                </Text>
                <Text size={14} muted style={styles.qty}>
                  {t(`unit.${l.unit}`, { count: l.quantity, n: l.quantity })}
                </Text>
                <ListingStatus status={l.status} needsConfirmation={l.needs_confirmation} />
                {l.status === 'active' && l.needs_confirmation && l.team_reminded ? (
                  <Text size={13} style={styles.reminded}>
                    {t('sell.teamReminded')}
                  </Text>
                ) : null}
              </View>
              <Icon name="chevronRight" size={18} color={colors.muted} />
            </Pressable>
            <ListingActions listing={l} />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 6, marginBottom: 20 },
  heading: { marginTop: 22, marginBottom: 10 },
  requests: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginTop: 14,
  },
  reminded: { marginTop: 4, color: colors.warning },
  spaces: { marginTop: 12, color: colors.textSecondary },
  full: { marginTop: 12, color: colors.warning },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 64, height: 64, borderRadius: radii.input, backgroundColor: colors.softFill },
  info: { flex: 1 },
  card: {
    flexGrow: 1,
    flexBasis: 360,
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  qty: { marginTop: 3, marginBottom: 4 },
  waiting: {
    backgroundColor: colors.softFill,
    borderRadius: radii.hero,
    padding: 14,
    marginTop: 14,
  },
  waitingRow: { marginTop: 4 },
});
