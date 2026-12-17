import { useState, type ReactNode } from 'react';
import {
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colors } from '../theme/colors';
import { Text } from './Text';

interface PhotoProps {
  source?: ImageSourcePropType;
  label?: string; // shown on the grey placeholder while there is no photo, or if it fails
  aspectRatio?: number;
  radius?: number;
  labelSize?: number;
  position?: string; // CSS object-position, web only, e.g. 'center 58%'
  style?: StyleProp<ViewStyle>;
  children?: ReactNode; // overlays such as the "Demo" pill
}

// A photo in a grey #E9EEEA frame. If the photo is missing or fails to load, the name is shown.
export function Photo({
  source,
  label,
  aspectRatio,
  radius = 0,
  labelSize = 12,
  position,
  style,
  children,
}: PhotoProps) {
  const [failed, setFailed] = useState(false);
  const showImage = source && !failed;
  return (
    <View style={[styles.frame, { aspectRatio, borderRadius: radius }, style]}>
      {showImage ? null : (
        <Text size={labelSize} weight={600} muted align="center" style={styles.label}>
          {label}
        </Text>
      )}
      {showImage ? (
        <Image
          source={source}
          accessibilityIgnoresInvertColors
          onError={() => setFailed(true)}
          style={[
            StyleSheet.absoluteFill,
            styles.image,
            position ? ({ objectPosition: position } as object) : null,
          ]}
          resizeMode="cover"
        />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: colors.placeholder,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { paddingHorizontal: 4 },
  image: { width: '100%', height: '100%' },
});
