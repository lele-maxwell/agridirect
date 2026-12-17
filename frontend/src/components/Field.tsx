import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors } from '../theme/colors';
import { fontFamilies } from '../theme/tokens';
import { Text } from './Text';

interface FieldProps extends Pick<
  TextInputProps,
  'value' | 'onChangeText' | 'autoComplete' | 'maxLength' | 'multiline' | 'keyboardType' | 'placeholder'
> {
  label: string;
  hint?: string;
}

// A labelled text box, tall enough to tap on a phone.
export function Field({ label, hint, ...input }: FieldProps) {
  return (
    <View style={styles.box}>
      <Text size={13} weight={700} style={styles.label}>
        {label}
      </Text>
      <TextInput
        {...input}
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        style={[styles.input, input.multiline && styles.multiline]}
      />
      {hint ? (
        <Text size={12} muted style={styles.hint}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginBottom: 16 },
  label: { marginBottom: 6 },
  input: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.text,
    fontFamily: fontFamilies[400],
  },
  multiline: { height: 96, paddingTop: 12, textAlignVertical: 'top' },
  hint: { marginTop: 4, lineHeight: 17 },
});
