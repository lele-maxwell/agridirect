import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { ApiError } from '../../api/client';
import type { ApiListingStatus, ApiMyListing } from '../../api/types';
import { Button } from '../../components/Button';
import { Text } from '../../components/Text';
import { useToast } from '../../components/Toast';
import { useDeleteListing, useListingAction, type ListingAction } from '../../hooks/useMyListings';
import { useOnline } from '../../hooks/useOnline';
import { colors } from '../../theme/colors';

// What a seller can do from each state (a live listing that needs confirming gets its own set below) (see docs/features/listing-actions.md). Delete is always there.
const actionsFor: Partial<Record<ApiListingStatus, ListingAction[]>> = {
  active: ['renew', 'pause', 'sold'],
  paused: ['resume', 'sold'],
  sold: ['renew'],
  expired: ['renew'],
};

// Plain buttons under a listing in My produce. Delete asks first.
export function ListingActions({ listing, stacked = false }: { listing: ApiMyListing; stacked?: boolean }) {
  const { t } = useTranslation();
  const toast = useToast();
  const online = useOnline();
  const act = useListingAction();
  const remove = useDeleteListing();
  const [asking, setAsking] = useState(false);
  const busy = act.isPending || remove.isPending;
  const failed = act.error ?? remove.error;

  // A live listing nobody confirmed for a while: ask the seller first, in plain words.
  const stale = listing.status === 'active' && listing.needs_confirmation;
  const actions = stale
    ? (['confirm', 'sold', 'pause'] as ListingAction[])
    : (actionsFor[listing.status] ?? []);
  const label = (a: ListingAction) =>
    a === 'confirm'
      ? 'sell.actions.stillHave'
      : stale && a === 'sold'
        ? 'sell.actions.soldNo'
        : `sell.actions.${a}`;

  const run = (action: ListingAction) =>
    act.mutate({ id: listing.id, action }, { onSuccess: () => toast(t(`sell.actions.done.${action}`)) });

  if (asking) {
    return (
      <View style={styles.box}>
        <Text size={14} weight={700}>
          {t('sell.actions.confirm', { title: listing.title })}
        </Text>
        <View style={styles.row}>
          <Button
            label={t('sell.actions.deleteYes')}
            variant="danger"
            height={44}
            size={14}
            disabled={busy}
            onPress={() =>
              remove.mutate(listing.id, { onSuccess: () => toast(t('sell.actions.done.delete')) })
            }
          />
          <Button
            label={t('sell.actions.keep')}
            variant="small"
            height={44}
            size={14}
            onPress={() => setAsking(false)}
          />
        </View>
        {failed ? <Problem error={failed} /> : null}
      </View>
    );
  }

  return (
    <View style={styles.box}>
      {stale ? (
        <Text size={14} weight={700} style={styles.ask}>
          {t('sell.actions.stillAsk', { title: listing.title })}
        </Text>
      ) : null}
      <View style={stacked ? styles.stack : styles.row}>
        {actions.map((a) => (
          <Button
            key={a}
            label={t(label(a))}
            variant={
              a === 'renew' || a === 'resume' || a === 'confirm'
                ? stacked
                  ? 'primary'
                  : 'smallPrimary'
                : stacked
                  ? 'secondary'
                  : 'small'
            }
            height={stacked ? 52 : 40}
            size={stacked ? 15 : 13}
            style={stacked ? undefined : styles.cell}
            disabled={busy || !online}
            onPress={() => run(a)}
          />
        ))}
        <Button
          label={t('sell.actions.delete')}
          variant="danger"
          height={stacked ? 52 : 40}
          size={stacked ? 15 : 13}
          style={stacked ? undefined : styles.cell}
          disabled={busy || !online}
          onPress={() => setAsking(true)}
        />
      </View>
      {!online ? (
        <Text size={12} muted style={styles.note}>
          {t('sell.actions.offline')}
        </Text>
      ) : null}
      {failed ? <Problem error={failed} /> : null}
    </View>
  );
}

function Problem({ error }: { error: Error }) {
  const { t } = useTranslation();
  const known = ['not_allowed_now', 'listing_expired', 'no_live_space'];
  const code = error instanceof ApiError ? error.code : '';
  return (
    <Text size={13} color={colors.danger} style={styles.note}>
      {t(`sell.actions.error.${known.includes(code) ? code : 'unknown'}`)}
    </Text>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  cell: { flexGrow: 1, flexBasis: '45%' },
  stack: { gap: 10, marginTop: 4 },
  note: { marginTop: 8 },
  ask: { marginBottom: 4 },
});
