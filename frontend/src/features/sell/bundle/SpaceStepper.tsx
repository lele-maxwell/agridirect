import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '../../../components/Text';
import { colors } from '../../../theme/colors';
import { fontFamilies } from '../../../theme/tokens';
import { snapSpaces } from './spaces';

// "How much space": minus and plus move by one bundle (5 listings); the number can also be typed, and
// is rounded up to a multiple of 5 when the seller leaves the box.
export function SpaceStepper({
  spaces,
  step,
  maxUnits,
  onChange,
}: {
  spaces: number;
  step: number;
  maxUnits: number;
  onChange: (spaces: number) => void;
}) {
  const { t } = useTranslation();
  // What is being typed; null while the box just shows the chosen number.
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? String(spaces);
  const move = (to: number) => {
    setTyped(null);
    onChange(to);
  };
  const max = step * maxUnits;
  const commit = () => move(snapSpaces(text, step, maxUnits));

  return (
    <View>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="−"
          disabled={spaces <= step}
          onPress={() => move(spaces - step)}
          style={[styles.round, spaces <= step && styles.off]}
        >
          <Text size={22} weight={700}>
            −
          </Text>
        </Pressable>
        <View style={styles.middle}>
          <TextInput
            accessibilityLabel={t('sell.bundle.howMuch')}
            keyboardType="numeric"
            value={text}
            maxLength={4}
            onChangeText={(v) => setTyped(v.replace(/[^0-9]/g, ''))}
            onBlur={commit}
            onSubmitEditing={commit}
            style={styles.input}
          />
          <Text size={13} muted>
            {t('sell.bundle.listings')}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="+"
          disabled={spaces >= max}
          onPress={() => move(spaces + step)}
          style={[styles.round, spaces >= max && styles.off]}
        >
          <Text size={22} weight={700}>
            +
          </Text>
        </Pressable>
      </View>
      <Text size={12} muted align="center" style={styles.hint}>
        {t('sell.bundle.stepHint', { step, max })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  round: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  off: { opacity: 0.35 },
  middle: { flex: 1, alignItems: 'center' },
  input: {
    width: '100%',
    textAlign: 'center',
    fontFamily: fontFamilies[800],
    fontSize: 38,
    lineHeight: 44,
    color: colors.text,
    padding: 0,
  },
  hint: { marginTop: 8 },
});
