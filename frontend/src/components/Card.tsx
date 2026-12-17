import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { colors } from '../theme/colors';
import { radii } from '../theme/tokens';

interface CardProps extends ViewProps {
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

// White surface with a 1 px border and 18 px corners. Flat: no shadow.
export function Card({ radius = radii.card, style, ...rest }: CardProps) {
  return (
    <View
      {...rest}
      style={[
        { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: radius },
        style,
      ]}
    />
  );
}
