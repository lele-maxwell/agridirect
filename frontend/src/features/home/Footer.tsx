import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '../../components/Icon';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useGo } from '../../hooks/useGo';
import { colors } from '../../theme/colors';

interface Link {
  label: string;
  path: string;
}

function Column({ title, links }: { title: string; links: Link[] }) {
  const go = useGo();
  return (
    <View style={styles.column}>
      <Text size={13} weight={700} color={colors.white} style={styles.heading}>
        {title}
      </Text>
      {links.map((l) => (
        <Pressable key={l.label} accessibilityRole="link" onPress={() => go(l.path)}>
          <Text size={14} color={colors.footerText}>
            {l.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Footer() {
  const { t } = useTranslation();
  return (
    <View style={styles.footer}>
      <Wrap style={styles.wrap}>
        <View style={styles.top}>
          <View style={styles.brand}>
            <View style={styles.logo}>
              <Icon name="leaf" size={34} color={colors.footerBrand} />
              <Text size={30} weight={800} tracking={-0.03} color={colors.white}>
                AgriDirect
              </Text>
            </View>
            <Text size={14} color={colors.footerText} line={1.6} style={styles.tagline}>
              {t('footer.tagline')}
            </Text>
          </View>
          <View style={styles.columns}>
            <Column
              title={t('footer.marketplace')}
              links={[
                { label: t('footer.browse'), path: '/produce' },
                { label: t('footer.prices'), path: '/prices' },
                { label: t('footer.install'), path: '/' },
              ]}
            />
            <Column
              title={t('footer.sellers')}
              links={[
                { label: t('footer.start'), path: '/sell' },
                { label: t('footer.signin'), path: '/sell' },
              ]}
            />
            <Column
              title={t('footer.help')}
              links={[
                { label: t('footer.how'), path: '/help' },
                { label: t('footer.support'), path: '/help' },
              ]}
            />
          </View>
        </View>
        <Text
          size={64}
          weight={800}
          tracking={-0.04}
          color="rgba(255,255,255,.07)"
          numberOfLines={1}
          style={styles.mark}
          aria-hidden
        >
          AgriDirect
        </Text>
        <View style={styles.legal}>
          <Text size={12} color={colors.footerText}>
            {t('footer.copy')}
          </Text>
          <Text size={12} color={colors.footerText}>
            {t('footer.demo')}
          </Text>
        </View>
      </Wrap>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { backgroundColor: colors.footer },
  wrap: { paddingTop: 44, paddingBottom: 24 },
  top: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 48, rowGap: 32, justifyContent: 'space-between' },
  brand: { flexGrow: 1, flexBasis: 280, maxWidth: 380 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tagline: { marginTop: 12 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 56, rowGap: 28 },
  column: { gap: 10 },
  heading: { letterSpacing: 0.05 * 13 },
  mark: { marginTop: 36, lineHeight: 64, overflow: 'hidden' },
  legal: {
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,.12)',
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 20,
    rowGap: 8,
    justifyContent: 'space-between',
  },
});
