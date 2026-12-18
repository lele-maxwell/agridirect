import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Text } from '../../components/Text';
import { colors } from '../../theme/colors';
import { preparePhoto } from './photoUpload';

export interface HeldPhoto {
  uri: string;
  blob: Blob;
}

const MAX_PHOTOS = 5;

// Photos chosen while adding new produce, before it is saved: they are sent when the draft is saved.
export function NewPhotos({ photos, onChange }: { photos: HeldPhoto[]; onChange: (p: HeldPhoto[]) => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const full = photos.length >= MAX_PHOTOS;

  const add = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      const asset = result.canceled ? undefined : result.assets[0];
      if (asset) onChange([...photos, { uri: asset.uri, blob: await preparePhoto(asset) }]);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.box}>
      <Text size={13} weight={700} style={styles.label}>
        {t('sell.photos.title')}
      </Text>
      <View style={styles.row}>
        {photos.map((p, i) => (
          <View key={p.uri} style={styles.item}>
            <Image source={{ uri: p.uri }} style={styles.image} accessibilityIgnoresInvertColors />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('sell.photos.remove')}
              onPress={() => onChange(photos.filter((_, j) => j !== i))}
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
        label={t('sell.photos.add')}
        variant="secondary"
        height={48}
        disabled={busy || full}
        onPress={() => void add()}
      />
      <Text size={12} muted style={styles.hint}>
        {t(full ? 'sell.photos.full' : 'sell.photos.hint')}
      </Text>
      {failed ? (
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
});
