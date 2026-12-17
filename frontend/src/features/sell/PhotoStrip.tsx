import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import type { ApiMyListing } from '../../api/types';
import { Button } from '../../components/Button';
import { Text } from '../../components/Text';
import { useAddPhoto, useRemovePhoto } from '../../hooks/useMyListings';
import { colors } from '../../theme/colors';

const MAX_PHOTOS = 5;

// The photos of a listing being edited, with Add and Remove.
export function PhotoStrip({ listing }: { listing: ApiMyListing }) {
  const { t } = useTranslation();
  const add = useAddPhoto(listing.id);
  const remove = useRemovePhoto(listing.id);
  const full = listing.photos.length >= MAX_PHOTOS;
  return (
    <View style={styles.box}>
      <Text size={13} weight={700} style={styles.label}>
        {t('sell.photos.title')}
      </Text>
      <View style={styles.row}>
        {listing.photos.map((p) => (
          <View key={p.id} style={styles.item}>
            <Image source={{ uri: p.url }} style={styles.image} accessibilityIgnoresInvertColors />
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
        onPress={() => add.mutate()}
      />
      <Text size={12} muted style={styles.hint}>
        {t(full ? 'sell.photos.full' : 'sell.photos.hint')}
      </Text>
      {add.data === 'queued' ? (
        <Text size={13} weight={700} style={styles.queued}>
          {t('sell.outbox.photoKept')}
        </Text>
      ) : null}
      {add.isError ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t('sell.photos.failed')}
        </Text>
      ) : null}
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
  error: { color: colors.danger, marginTop: 8 },
  queued: { color: colors.primaryLightText, marginTop: 8 },
});
