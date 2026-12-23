import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { smallPhoto } from '../api/mapListing';
import type { ApiPhoto } from '../api/types';
import { colors } from '../theme/colors';
import { Photo } from './Photo';
import { PhotoViewer } from './PhotoViewer';

interface PhotoGalleryProps {
  photos: ApiPhoto[];
  title: string;
  /** Shown on the grey frame when there is no photo. */
  empty: string;
  radius?: number;
  children?: ReactNode; // overlays such as the "Demo" pill
}

// The photos of a listing: one big, the others small under it. Tap the big one to see it whole.
export function PhotoGallery({ photos, title, empty, radius = 14, children }: PhotoGalleryProps) {
  const { t } = useTranslation();
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const shown = Math.min(at, photos.length - 1);
  if (photos.length === 0) {
    return (
      <Photo label={empty} labelSize={14} aspectRatio={4 / 3} radius={radius}>
        {children}
      </Photo>
    );
  }
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('gallery.open', { title })}
        onPress={() => setOpen(true)}
      >
        <Photo
          key={photos[shown].id}
          source={{ uri: photos[shown].url }}
          label={t('gallery.broken')}
          aspectRatio={4 / 3}
          radius={radius}
        >
          {children}
        </Photo>
      </Pressable>
      {photos.length > 1 ? (
        <View style={styles.row}>
          {photos.map((p, i) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={t('gallery.show', { n: i + 1, total: photos.length })}
              aria-current={i === shown}
              onPress={() => setAt(i)}
              style={[styles.small, i === shown ? styles.on : null]}
            >
              <Image source={{ uri: smallPhoto(p) }} style={styles.image} accessibilityIgnoresInvertColors />
            </Pressable>
          ))}
        </View>
      ) : null}
      <PhotoViewer photos={photos} at={shown} onMove={setAt} visible={open} onClose={() => setOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, marginTop: 8 },
  small: {
    flex: 1,
    maxWidth: 52,
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 1,
  },
  on: { borderColor: colors.primary },
  image: { width: '100%', height: '100%', borderRadius: 9, backgroundColor: colors.placeholder },
});
