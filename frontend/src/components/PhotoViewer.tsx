import { useTranslation } from 'react-i18next';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';

import type { ApiPhoto } from '../../api/types';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Text } from '../../components/Text';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

interface PhotoViewerProps {
  photos: ApiPhoto[];
  at: number;
  onMove: (at: number) => void;
  visible: boolean;
  onClose: () => void;
}

// A photo over the whole screen, not cropped, with previous and next.
export function PhotoViewer({ photos, at, onMove, visible, onClose }: PhotoViewerProps) {
  const { t } = useTranslation();
  const step = (by: number) => onMove((at + by + photos.length) % photos.length);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('admin.photos.close')}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <Image source={{ uri: photos[at].url }} resizeMode="contain" style={styles.image} />
        {photos.length > 1 ? (
          <View style={styles.bar}>
            <Button
              label={t('admin.photos.previous')}
              variant="light"
              height={44}
              style={styles.step}
              onPress={() => step(-1)}
            />
            <Text size={14} weight={700} color={colors.white}>
              {at + 1} / {photos.length}
            </Text>
            <Button
              label={t('admin.photos.next')}
              variant="light"
              height={44}
              style={styles.step}
              onPress={() => step(1)}
            />
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('admin.photos.close')}
          onPress={onClose}
          style={styles.close}
        >
          <Icon name="x" size={18} />
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(20,38,28,.92)', padding: 16, paddingTop: 72 },
  image: { flex: 1, width: '100%', pointerEvents: 'none' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 16,
  },
  step: { paddingHorizontal: 22 },
  close: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
