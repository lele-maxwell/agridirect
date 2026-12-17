import { Children, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

interface GridProps {
  columns: number;
  gap: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

// Equal columns. On the web it is a CSS grid (like the prototype); on phones it wraps rows.
export function Grid({ columns, gap, children, style }: GridProps) {
  if (Platform.OS === 'web') {
    const grid = {
      display: 'grid',
      gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
      gap,
    } as unknown as ViewStyle;
    return <View style={[grid, style]}>{children}</View>;
  }
  return (
    <View style={[styles.row, { marginHorizontal: -gap / 2 }, style]}>
      {Children.map(children, (child) => (
        <View style={{ width: `${100 / columns}%`, padding: gap / 2 }}>{child}</View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap' } });
