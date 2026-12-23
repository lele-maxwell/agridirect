import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { smallPhoto } from '../../api/mapListing';
import type { ApiMyListing } from '../../api/types';
import { Button } from '../../components/Button';
import { Text } from '../../components/Text';
import { useAddPhoto, useOutboxSync, useRemovePhoto } from '../../hooks/useMyListings';
import { useOnline } from '../../hooks/useOnline';
import { colors } from '../../theme/colors';
import { useQueued } from './outbox/queue';
import { PhotoNotes } from './PhotoNotes';
import { MAX_PHOTOS } from './pickPhotos';

// The photos of a listing being edited, with Add and Remove.
// `flush`: no space under it, when it sits inside a card.
export function PhotoStrip({ listing, flush = false }: { listing: ApiMyListing; flush?: boolean }) {
  const { t } = useTranslation();
  const add = useAddPhoto(listing.id);
  const remove = useRemovePhoto(listing.id);
  // Photos kept on this phone go out from here too, and the note goes away once they are sent.
  useOutboxSync(true, useOnline());
  const waiting = useQueued().some((o) => o.kind === 'addPhoto' && o.listingId === listing.id);
  const full = listing.photos.length >= MAX_PHOTOS;
  return (
    <View style={flush ? null : styles.box}>
      <Text size={13} weight={700} style={styles.label}>
        {t('sell.photos.title')}
      </Text>
      <View style={styles.row}>
        {listing.photos.map((p) => (
          <View key={p.id} style={styles.item}>
            <Image source={{ uri: smallPhoto(p) }} style={styles.image} accessibilityIgnoresInvertColors />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('sell.photos.remove')}
              disabled={remove.isPending}
              onPress={() => remove.mutate(p.id)}
              style={styles.remove}
            >
              <Text size={14} weight={800} color={colors.white}>
                ×
              </Text>
            </Pressable>
          </View>
        ))}
      </View>
      <Button
        label={t(add.isPending ? 'sell.photos.sending' : 'sell.photos.add')}
        variant="secondary"
        height={48}
        disabled={add.isPending || full}
        onPress={() => add.mutate(MAX_PHOTOS - listing.photos.length)}
      />
      <Text size={12} muted style={styles.hint}>
        {t(full ? 'sell.photos.full' : 'sell.photos.hint')}
      </Text>
      {waiting ? (
        <Text size={13} weight={700} style={styles.queued}>
          {t('sell.outbox.photoKept')}
        </Text>
      ) : null}
      <PhotoNotes failed={add.isError ? 1 : (add.data?.failed ?? 0)} leftOut={add.data?.leftOut ?? 0} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginBottom: 20 },
  label: { marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  item: { width: 88, height: 88 },
  image: { width: 88, height: 88, borderRadius: 16, backgroundColor: colors.placeholder },
  remove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(20,38,28,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: { marginTop: 6, lineHeight: 17 },
  queued: { color: colors.primaryLightText, marginTop: 8 },
});
