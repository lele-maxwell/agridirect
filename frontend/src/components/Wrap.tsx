import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { layout } from '../theme/tokens';
import { useBreakpoint } from '../theme/useBreakpoint';

interface WrapProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

// Page content column: up to 1160 px (1240 px when wide), 16 px side padding on phones, 32 px on web.
export function Wrap({ children, style }: WrapProps) {
  const { isWeb, isWide } = useBreakpoint();
  const pad = isWeb ? layout.padWeb : layout.padPhone;
  return (
    <View
      style={[
        {
          width: '100%',
          maxWidth: isWide ? layout.maxWidthWide : layout.maxWidth,
          alignSelf: 'center',
          paddingHorizontal: pad,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
