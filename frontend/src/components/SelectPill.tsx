import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '../theme/colors';
import { radii } from '../theme/tokens';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { Text } from './Text';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface SelectPillProps<T extends string> {
  label: string; // accessible name, e.g. "Region"
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
}

// A round filter button that shows the current choice and opens the list of choices.
export function SelectPill<T extends string>({ label, value, options, onChange }: SelectPillProps<T>) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value)?.label ?? '';
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current}`}
        onPress={() => setOpen(true)}
        style={styles.pill}
      >
        <Text size={14} weight={600}>
          {current}
        </Text>
        <Icon name="chevronDown" size={12} strokeWidth={2.5} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        {options.map((o) => (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: o.value === value }}
            onPress={() => {
              onChange(o.value);
              setOpen(false);
            }}
            style={styles.row}
          >
            <Text
              size={15}
              weight={o.value === value ? 700 : 500}
              color={o.value === value ? colors.primary : colors.text}
            >
              {o.label}
            </Text>
            <View style={styles.tick}>
              {o.value === value ? <Icon name="check" size={18} color={colors.primary} /> : null}
            </View>
          </Pressable>
        ))}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 40,
    paddingLeft: 16,
    paddingRight: 14,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.white,
    flexShrink: 0,
    cursor: 'pointer',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  tick: { width: 20, alignItems: 'center' },
});
