import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { Icon } from '../../components/Icon';
import { Text } from '../../components/Text';
import { useToast } from '../../components/Toast';
import { Wrap } from '../../components/Wrap';
import { useGo } from '../../hooks/useGo';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { useBreakpoint, type Breakpoint } from '../../theme/useBreakpoint';

const heroImage = require('../../../assets/heroimage.jpeg');

// Sizes from the prototype for each layout: phone, web, wide.
const size: Record<
  Breakpoint,
  { h1: number; text: number; search: number; trust: number; top: number; bottom: number }
> = {
  phone: { h1: 27, text: 15, search: 52, trust: 13, top: 8, bottom: 30 },
  web: { h1: 42, text: 15, search: 52, trust: 13, top: 56, bottom: 64 },
  wide: { h1: 52, text: 18, search: 60, trust: 14, top: 72, bottom: 80 },
};

// A CSS gradient lays a white fade over the photo so the text stays readable.
const fade: Record<Breakpoint, string> = {
  phone: 'linear-gradient(180deg, rgba(255,255,255,.66) 0%, rgba(255,255,255,.86) 60%, #FFFFFF 100%)',
  web: 'linear-gradient(90deg, #FFFFFF 0%, #FFFFFF 38%, rgba(255,255,255,.88) 50%, rgba(255,255,255,.35) 68%, rgba(255,255,255,0) 85%)',
  wide: 'linear-gradient(90deg, #FFFFFF 0%, #FFFFFF 36%, rgba(255,255,255,.9) 46%, rgba(255,255,255,.4) 62%, rgba(255,255,255,0) 78%)',
};

export function HeroSection() {
  const { t } = useTranslation();
  const go = useGo();
  const toast = useToast();
  const { bp, isWeb, isWide } = useBreakpoint();
  const s = size[bp];
  const imageBox = (isWeb ? { left: 'auto', right: 0, width: isWide ? '66%' : '62%' } : {}) as ViewStyle;

  return (
    <View style={[styles.hero, isWide && styles.heroWide]}>
      <Image
        source={heroImage}
        accessibilityLabel={t('home.heroAlt')}
        style={[StyleSheet.absoluteFill, styles.image, imageBox, { objectPosition: 'center 60%' } as object]}
        resizeMode="cover"
      />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundImage: fade[bp] } as object]} />
      <Wrap style={styles.wrap}>
        <View
          style={{
            paddingTop: s.top,
            paddingBottom: s.bottom,
            maxWidth: isWide ? 640 : isWeb ? 560 : undefined,
          }}
        >
          <Text
            accessibilityRole="header"
            size={s.h1}
            weight={800}
            line={isWide ? 1.08 : 1.15}
            tracking={isWide ? -0.035 : -0.025}
            style={{ marginTop: 6, marginBottom: isWide ? 18 : 10 }}
          >
            {t('home.heroA')}{' '}
            <Text size={s.h1} weight={800} color={colors.primary} tracking={isWide ? -0.035 : -0.025}>
              {t('home.heroB')}
            </Text>
          </Text>
          <Text
            size={s.text}
            muted
            line={1.55}
            style={{ maxWidth: isWide ? 560 : 520, marginBottom: isWide ? 26 : 18 }}
          >
            {t('home.heroText')}
          </Text>
          <View style={styles.searchRow}>
            <Pressable
              accessibilityRole="search"
              accessibilityLabel={t('home.search')}
              onPress={() => go('/produce')}
              style={[styles.search, { height: s.search }]}
            >
              <Icon name="search" size={18} color={colors.primary} />
              <Text size={isWide ? 16 : 14} muted>
                {t('home.search')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.searchPhoto')}
              onPress={() => toast(t('soon.text'))}
              style={[styles.camera, { width: s.search, height: s.search }]}
            >
              <Icon name="camera" size={20} color={colors.white} />
            </Pressable>
          </View>
          <View style={[styles.trust, { marginTop: isWide ? 20 : 16 }]}>
            {(['trust1', 'trust2', 'trust3'] as const).map((k) => (
              <Text key={k} size={s.trust} weight={600} color={colors.textSecondary}>
                ✓ {t(`home.${k}`)}
              </Text>
            ))}
          </View>
        </View>
      </Wrap>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  heroWide: { minHeight: 600, justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  wrap: { position: 'relative', paddingTop: 18 },
  searchRow: { flexDirection: 'row', gap: 8, maxWidth: 540 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: radii.pill,
    cursor: 'pointer',
  },
  camera: {
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  trust: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 8 },
});
