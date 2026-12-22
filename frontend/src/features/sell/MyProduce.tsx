import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { unseenCount, useAlerts } from '../../hooks/useAlerts';
import { useGo } from '../../hooks/useGo';
import { useMyListings, useMyRequests, useOutboxSync, useQuota } from '../../hooks/useMyListings';
import { useOnline } from '../../hooks/useOnline';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { BundleSheet } from './bundle/BundleSheet';
import { GetMoreButton } from './bundle/GetMoreButton';
import { ListingCard } from './ListingCard';
import { useQueued } from './outbox/queue';
import { sentAt, thisWeek } from './requestTime';

// An approved seller's dashboard: Add produce, spaces left, buyer requests, alerts, top products.
export function MyProduce() {
  const { t, i18n } = useTranslation();
  const go = useGo();
  const [more, setMore] = useState(false);
  const mine = useMyListings(true);
  const quota = useQuota(true);
  const requests = useMyRequests(true);
  const alerts = useAlerts(true);
  const online = useOnline();
  const waiting = useQueued();
  useOutboxSync(true, online);
  const fresh = unseenCount(alerts.data);
  // The products buyers care about most: contact taps first, then views.
  const top = [...(mine.data ?? [])]
    .filter((l) => l.status === 'active')
    .sort((a, b) => b.contact_taps - a.contact_taps || b.views - a.views)
    .slice(0, 3);
  return (
    <View style={styles.box}>
      <Button label={t('sell.listing.add')} height={64} size={18} onPress={() => go('/sell/new')} />
      {quota.data ? (
        <View style={styles.quotaRow}>
          <View style={styles.quotaText}>
            <Text size={13} weight={700} style={quota.data.left === 0 ? styles.full : styles.spaces}>
              {t(quota.data.left === 0 ? 'sell.quota.none' : 'sell.quota.left', {
                left: quota.data.left,
                limit: quota.data.limit,
              })}
            </Text>
            {quota.data.bundle_until ? (
              <Text size={13} muted style={styles.until}>
                {t('sell.quota.bundleUntil', {
                  date: new Intl.DateTimeFormat(i18n.language === 'fr' ? 'fr-FR' : 'en-GB', {
                    day: 'numeric',
                    month: 'long',
                  }).format(new Date(sentAt(quota.data.bundle_until))),
                })}
              </Text>
            ) : null}
          </View>
          <GetMoreButton
            label={t('sell.bundle.getMore')}
            urgent={quota.data.left === 0}
            onPress={() => setMore(true)}
          />
        </View>
      ) : null}
      <BundleSheet visible={more} onClose={() => setMore(false)} />
      <View style={styles.links}>
        {requests.data ? (
          <Pressable accessibilityRole="button" onPress={() => go('/sell/requests')} style={styles.link}>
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
        <Pressable accessibilityRole="button" onPress={() => go('/alerts')} style={styles.link}>
          <Text size={15} weight={800}>
            {t('nav.alerts')}
          </Text>
          <Text size={13} muted>
            {fresh > 0 ? t('sell.alertsNew', { count: fresh }) : t('sell.alertsNone')}
          </Text>
        </Pressable>
      </View>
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
      <View style={styles.head}>
        <Text size={19} weight={800}>
          {t('sell.top')}
        </Text>
        <Pressable accessibilityRole="link" onPress={() => go('/sell/produce')}>
          <Text size={14} weight={700} color={colors.primary}>
            {t('sell.seeAll')}
          </Text>
        </Pressable>
      </View>
      {mine.isPending ? <StateNotice kind="loading" /> : null}
      {mine.isError && !mine.data ? <StateNotice kind="error" onRetry={() => void mine.refetch()} /> : null}
      {mine.data && mine.data.length === 0 ? (
        <Text size={14} muted>
          {t('sell.listing.none')}
        </Text>
      ) : null}
      {mine.data && mine.data.length > 0 && top.length === 0 ? (
        <Text size={14} muted>
          {t('sell.noneLive')}
        </Text>
      ) : null}
      <View style={styles.list}>
        {top.map((l) => (
          <ListingCard key={l.id} listing={l} actions={false} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 6, marginBottom: 20 },
  quotaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 12,
  },
  quotaText: { flex: 1 },
  spaces: { color: colors.textSecondary },
  full: { color: colors.warning },
  until: { marginTop: 4 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 14 },
  link: {
    flexGrow: 1,
    flexBasis: 240,
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    cursor: 'pointer',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 10,
  },
  list: { gap: 10 },
  waiting: { backgroundColor: colors.softFill, borderRadius: radii.hero, padding: 14, marginTop: 14 },
  waitingRow: { marginTop: 4 },
});
