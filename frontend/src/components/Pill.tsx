import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '../theme/colors';
import { radii } from '../theme/tokens';
import { Text } from './Text';

interface PillProps {
  children: ReactNode;
  color?: string;
  background?: string;
  size?: number;
  weight?: 500 | 600;
  padH?: number;
  padV?: number;
  borderColor?: string;
  style?: StyleProp<ViewStyle>;
}

// Small round label. Status is coloured text on neutral grey, never a coloured box.
export function Pill({
  children,
  color = colors.text,
  background = colors.softFill,
  size = 11,
  weight = 600,
  padH = 9,
  padV = 3,
  borderColor,
  style,
}: PillProps) {
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: background, paddingHorizontal: padH, paddingVertical: padV },
        borderColor ? { borderColor, borderWidth: 1 } : null,
        style,
      ]}
    >
      {typeof children === 'string' ? (
        <Text size={size} weight={weight} color={color}>
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
});
