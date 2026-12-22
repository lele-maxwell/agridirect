import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '../../../components/Icon';
import { Text } from '../../../components/Text';
import { colors } from '../../../theme/colors';
import { OPERATORS, type Operator } from './operators';

// Two big choices with the real logos. The chosen one gets a dark green frame and a tick.
export function OperatorCards({ value, onChange }: { value: Operator; onChange: (o: Operator) => void }) {
  return (
    <View style={styles.row}>
      {OPERATORS.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="button"
            accessibilityLabel={o.name}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.key)}
            style={[styles.card, on && styles.on]}
          >
            <View style={[styles.logoBox, { backgroundColor: o.ground }]}>
              <Image source={o.logo} resizeMode="contain" style={styles.logo} />
            </View>
            <View style={styles.label}>
              <Text size={14} weight={700}>
                {o.name}
              </Text>
              <View style={[styles.dot, on && styles.dotOn]}>
                {on ? <Icon name="check" size={12} color={colors.white} strokeWidth={3} /> : null}
              </View>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  card: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.white,
    overflow: 'hidden',
    cursor: 'pointer',
  },
  on: { borderColor: colors.primary },
  logoBox: { height: 78, alignItems: 'center', justifyContent: 'center' },
  logo: { width: '100%', height: '100%' },
  label: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10 },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
