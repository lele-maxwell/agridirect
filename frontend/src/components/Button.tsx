import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '../theme/colors';
import { radii } from '../theme/tokens';
import { Text } from './Text';

export type ButtonVariant =
  'primary' | 'secondary' | 'danger' | 'whatsapp' | 'small' | 'smallPrimary' | 'outline' | 'light';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: ReactNode;
  height?: number;
  size?: number; // label size
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const look: Record<ButtonVariant, { bg: string; hover: string; fg: string; border: string; bw: number }> = {
  primary: {
    bg: colors.primary,
    hover: colors.primaryHover,
    fg: colors.white,
    border: colors.primary,
    bw: 0,
  },
  secondary: { bg: colors.white, hover: colors.white, fg: colors.primary, border: colors.primary, bw: 1.5 },
  danger: { bg: colors.white, hover: colors.white, fg: colors.danger, border: colors.dangerBorder, bw: 1.5 },
  whatsapp: { bg: colors.whatsapp, hover: colors.whatsapp, fg: colors.white, border: colors.whatsapp, bw: 0 },
  small: { bg: colors.white, hover: colors.white, fg: colors.text, border: colors.inputBorder, bw: 1 },
  smallPrimary: {
    bg: colors.primary,
    hover: colors.primaryHover,
    fg: colors.white,
    border: colors.primary,
    bw: 0,
  },
  // white outline on the dark green band
  outline: {
    bg: 'transparent',
    hover: 'rgba(255,255,255,.12)',
    fg: colors.white,
    border: 'rgba(255,255,255,.5)',
    bw: 1,
  },
  light: { bg: colors.white, hover: colors.softFill, fg: colors.primary, border: colors.white, bw: 0 },
};

// Pill button. One primary button per screen. Sizes follow the design guide: 50 px, small 36 px.
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  height,
  size,
  disabled,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const v = look[variant];
  const small = variant === 'small' || variant === 'smallPrimary';
  const outline = variant === 'outline';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      style={(state) => {
        const hovered = (state as { hovered?: boolean }).hovered;
        return [
          styles.base,
          {
            height: height ?? (outline ? 40 : small ? 36 : 50),
            paddingHorizontal: outline ? 16 : small ? 14 : 0,
            backgroundColor: hovered ? v.hover : v.bg,
            borderColor: v.border,
            borderWidth: v.bw,
            opacity: disabled ? 0.5 : 1,
          },
          !small && !outline && styles.block,
          style,
        ];
      }}
    >
      <View style={styles.content}>
        {icon}
        <Text
          size={size ?? (small || outline ? 13 : 15)}
          weight={small && variant === 'small' ? 600 : outline || small ? 700 : 700}
          color={v.fg}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  block: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
