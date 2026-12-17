import { Platform, Text as RNText, type TextProps, type TextStyle } from 'react-native';

import { colors } from '../theme/colors';
import { fontFamilies, type FontWeight } from '../theme/tokens';

export interface AppTextProps extends TextProps {
  size?: number;
  weight?: FontWeight;
  color?: string;
  muted?: boolean;
  tracking?: number; // letter spacing in em, e.g. -0.02
  line?: number; // line height as a multiple of the size, e.g. 1.5
  align?: TextStyle['textAlign'];
}

// The one text component: Inter in the weight asked for, 14 px by default.
export function Text({
  size = 14,
  weight = 400,
  color,
  muted,
  tracking,
  line,
  align,
  style,
  ...rest
}: AppTextProps) {
  const family = fontFamilies[weight];
  const base: TextStyle = {
    fontFamily: Platform.OS === 'web' ? `${family}, system-ui, sans-serif` : family,
    fontSize: size,
    color: color ?? (muted ? colors.muted : colors.text),
    ...(tracking !== undefined ? { letterSpacing: tracking * size } : null),
    ...(line !== undefined ? { lineHeight: line * size } : null),
    ...(align ? { textAlign: align } : null),
  };
  return <RNText {...rest} style={[base, style]} />;
}
