import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '../theme/colors';
import { radii } from '../theme/tokens';
import type { SelectOption } from './SelectPill';
import { Text } from './Text';

// A row of round choices, the chosen one filled dark green. For a few choices that fit on one line.
export function Chips<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <View accessibilityLabel={label} style={styles.row}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.chip, on && styles.on]}
          >
            <Text size={14} weight={700} color={on ? colors.white : colors.text}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.white,
    justifyContent: 'center',
    cursor: 'pointer',
  },
  on: { backgroundColor: colors.primary, borderColor: colors.primary },
});
