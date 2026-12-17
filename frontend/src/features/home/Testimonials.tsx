import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '../../components/Text';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { useBreakpoint } from '../../theme/useBreakpoint';

// Sample quotes for the demo (initials only). Real ones replace these once there are real users.
const people = [
  { key: 'q1', initials: 'BN' },
  { key: 'q2', initials: 'ET' },
  { key: 'q3', initials: 'MN' },
  { key: 'q4', initials: 'IS' },
] as const;

// "What people say": one quote at a time, chosen with the round initials below it.
export function Testimonials() {
  const { t } = useTranslation();
  const { isWeb } = useBreakpoint();
  const [current, setCurrent] = useState(0);
  const who = people[current];

  return (
    <View style={[styles.card, isWeb && styles.cardWeb]}>
      <View style={[styles.head, isWeb && styles.headWeb]}>
        <Text size={12} weight={800} color={colors.primary} style={styles.eyebrow}>
          {t('testimonials.eyebrow')}
        </Text>
        <Text
          accessibilityRole="header"
          size={isWeb ? 28 : 22}
          weight={800}
          line={1.2}
          tracking={-0.02}
          style={styles.title}
        >
          {t('testimonials.title')}
        </Text>
        <Text size={12} muted>
          {t('testimonials.sample')}
        </Text>
      </View>
      <View style={styles.quote}>
        <Text size={64} weight={800} color={colors.verified} line={0.9} style={styles.mark}>
          “
        </Text>
        <Text size={isWeb ? 20 : 17} weight={600} line={1.6}>
          {t(`testimonials.${who.key}.text`)}
        </Text>
        <Text size={14} muted style={styles.by}>
          <Text size={14} weight={700} color={colors.primaryLightText}>
            {t(`testimonials.${who.key}.name`)}
          </Text>
          {' · '}
          {t(`testimonials.${who.key}.role`)}
        </Text>
        <View style={styles.dots}>
          {people.map((p, i) => (
            <Pressable
              key={p.key}
              accessibilityRole="button"
              accessibilityState={{ selected: i === current }}
              accessibilityLabel={t(`testimonials.${p.key}.name`)}
              onPress={() => setCurrent(i)}
              style={[styles.dot, i === current && styles.dotOn]}
            >
              <Text size={14} weight={800} color={i === current ? colors.white : colors.textSecondary}>
                {p.initials}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.band,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    marginTop: 32,
    gap: 18,
  },
  cardWeb: { flexDirection: 'row', alignItems: 'center', padding: 50, gap: 48 },
  head: {},
  headWeb: { flex: 1, minWidth: 0 },
  eyebrow: { letterSpacing: 0.06 * 12 },
  title: { marginTop: 8, marginBottom: 8 },
  quote: { flex: 1.3, minWidth: 0 },
  mark: { marginBottom: 6 },
  by: { marginTop: 18 },
  dots: { flexDirection: 'row', gap: 12, marginTop: 18 },
  dot: {
    width: 56,
    height: 56,
    borderRadius: radii.pill,
    backgroundColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  dotOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
