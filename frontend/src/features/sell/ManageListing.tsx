import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatDate, smallPhoto } from '../../api/mapListing';
import type { ApiMyListing } from '../../api/types';
import { Button } from '../../components/Button';
import { Photo } from '../../components/Photo';
import { Text } from '../../components/Text';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { ListingActions } from './ListingActions';
import { ListingStatus } from './ListingStatus';
import { PhotoStrip } from './PhotoStrip';
import { sentAt } from './requestTime';

// "Today" or the day, for the Last update box.
function lastUpdate(iso: string, today: string, lang: string): string {
  const d = new Date(sentAt(iso));
  if (d.toDateString() === new Date().toDateString()) return today;
  return d.toLocaleDateString(lang, { day: 'numeric', month: 'short' });
}

// A listing already created: what it is, how it is doing, and what the seller can do with it.
export function ManageListing({ listing, onEdit }: { listing: ApiMyListing; onEdit: () => void }) {
  const { t, i18n } = useTranslation();
  const changeable = listing.status === 'active' || listing.status === 'paused';
  return (
    <View>
      <View style={styles.card}>
        <Photo
          source={listing.photos[0] ? { uri: smallPhoto(listing.photos[0]) } : undefined}
          label={t('gallery.none')}
          radius={radii.input}
          style={styles.thumb}
        />
        <View style={styles.info}>
          <Text size={20} weight={800}>
            {listing.title}
          </Text>
          <Text size={14} muted style={styles.line}>
            {t(`unit.${listing.unit}`, { count: listing.quantity, n: listing.quantity })} ·{' '}
            {t('sell.listing.until').toLowerCase()}{' '}
            {formatDate(listing.available_until, i18n.language === 'fr' ? 'fr' : 'en')}
          </Text>
          <ListingStatus
            status={listing.status}
            needsConfirmation={listing.needs_confirmation}
            noSpace={listing.paused_for_space}
          />
        </View>
      </View>
      <View style={styles.help}>
        <Text size={14}>
          {t(`sell.listingHelp.${listing.paused_for_space ? 'no_space' : listing.status}`)}
        </Text>
      </View>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text size={22} weight={800}>
            {listing.views}
          </Text>
          <Text size={12} muted>
            {t('sell.manage.views')}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text size={22} weight={800}>
            {listing.contact_taps}
          </Text>
          <Text size={12} muted>
            {t('sell.manage.taps')}
          </Text>
        </View>
        <View style={styles.stat}>
          <Text size={22} weight={800}>
            {lastUpdate(listing.updated_at, t('sell.manage.today'), i18n.language)}
          </Text>
          <Text size={12} muted>
            {t('sell.manage.updated')}
          </Text>
        </View>
      </View>
      {changeable ? (
        <View style={styles.photos}>
          <PhotoStrip listing={listing} flush />
        </View>
      ) : null}
      {changeable ? (
        <Button
          label={t('sell.edit.details')}
          variant="secondary"
          height={52}
          size={15}
          style={styles.edit}
          onPress={onEdit}
        />
      ) : null}
      <ListingActions listing={listing} stacked />
    </View>
  );
}

const styles = StyleSheet.create({
  edit: { marginBottom: 10 },
  card: {
    flexDirection: 'row',
    gap: 14,
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  thumb: { width: 96, height: 96 },
  photos: {
    backgroundColor: colors.white,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
  },
  info: { flex: 1, justifyContent: 'center' },
  line: { marginTop: 3, marginBottom: 4 },
  help: {
    backgroundColor: colors.white,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginTop: 12,
  },
  stats: { flexDirection: 'row', gap: 12, marginTop: 12, marginBottom: 12 },
  stat: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
});
