import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Card } from '../../components/Card';
import { Photo } from '../../components/Photo';
import { Text } from '../../components/Text';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { useBreakpoint } from '../../theme/useBreakpoint';

const handshake = require('../../../assets/handshake.jpeg');

const points = ['p1', 'p2', 'p3'] as const;
const steps = ['s1', 's2', 's3'] as const;

// "Why buy direct": photo left and text right on web, stacked on a phone.
export function WhyBuyDirect() {
  const { t } = useTranslation();
  const { isWeb } = useBreakpoint();

  const head = (
    <View>
      <Text size={12} weight={800} color={colors.primary} style={styles.eyebrow}>
        {t('why.eyebrow')}
      </Text>
      <Text
        accessibilityRole="header"
        size={isWeb ? 28 : 22}
        weight={800}
        line={1.2}
        tracking={-0.02}
        style={styles.title}
      >
        {t('why.title')}
      </Text>
      <Text size={14} muted line={1.6} style={styles.text}>
        {t('why.text')}
      </Text>
    </View>
  );
  const list = (
    <View style={styles.points}>
      {points.map((k) => (
        <View key={k} style={styles.point}>
          <View style={styles.tick}>
            <Text size={13} weight={800} color={colors.primary}>
              ✓
            </Text>
          </View>
          <View style={styles.pointText}>
            <Text size={14} weight={700}>
              {t(`why.${k}t`)}
            </Text>
            <Text size={13} muted style={styles.pointDesc}>
              {t(`why.${k}d`)}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
  const image = (
    <Photo
      source={handshake}
      label="Handshake"
      aspectRatio={isWeb ? 551 / 545 : 16 / 10}
      radius={radii.hero}
      position="center 58%"
      style={isWeb ? styles.imageWeb : styles.imagePhone}
    />
  );

  return isWeb ? (
    <View style={[styles.why, styles.whyWeb]}>
      {image}
      <View style={styles.right}>
        {head}
        <View style={styles.gap}>{list}</View>
      </View>
    </View>
  ) : (
    <View style={styles.why}>
      {head}
      {image}
      {list}
    </View>
  );
}

// Three numbered steps.
export function HowItWorks() {
  const { t } = useTranslation();
  const { isWeb } = useBreakpoint();
  return (
    <View>
      <Text accessibilityRole="header" size={19} weight={800} tracking={-0.01} style={styles.howTitle}>
        {t('how.title')}
      </Text>
      <View style={[styles.steps, isWeb && styles.stepsWeb]}>
        {steps.map((k, i) => (
          <Card key={k} style={[styles.step, isWeb && styles.stepWeb]}>
            <View style={styles.num}>
              <Text size={14} weight={800} color={colors.white}>
                {i + 1}
              </Text>
            </View>
            <Text size={15} weight={700} style={styles.stepTitle}>
              {t(`how.${k}t`)}
            </Text>
            <Text size={13} muted line={1.5} style={styles.stepDesc}>
              {t(`how.${k}d`)}
            </Text>
          </Card>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  why: { paddingTop: 32, gap: 16 },
  whyWeb: { flexDirection: 'row', alignItems: 'center', gap: 40, paddingTop: 40 },
  imageWeb: { width: 520, flexShrink: 1 },
  imagePhone: { width: '100%' },
  right: { flex: 1, minWidth: 0 },
  gap: { marginTop: 16 },
  eyebrow: { letterSpacing: 0.06 * 12 },
  title: { marginTop: 8, marginBottom: 10 },
  text: { marginBottom: 16 },
  points: { gap: 12 },
  point: { flexDirection: 'row', gap: 12 },
  tick: {
    width: 26,
    height: 26,
    borderRadius: radii.pill,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointText: { flex: 1 },
  pointDesc: { marginTop: 2 },
  howTitle: { paddingTop: 32, paddingBottom: 12 },
  steps: { gap: 10 },
  stepsWeb: { flexDirection: 'row', gap: 16 },
  step: { padding: 18 },
  stepWeb: { flex: 1 },
  num: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: { marginTop: 12 },
  stepDesc: { marginTop: 4 },
});
