import { useSegments } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useGo } from '../../hooks/useGo';
import { colors } from '../../theme/colors';
import { layout, radii } from '../../theme/tokens';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { BarActions } from './BarActions';
import { buyerNav } from './nav';

function Brand({ iconSize, textSize }: { iconSize: number; textSize: number }) {
  const go = useGo();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="AgriDirect"
      onPress={() => go('/')}
      style={styles.brand}
    >
      <Icon name="leaf" size={iconSize} color={colors.primary} />
      <Text size={textSize} weight={800} tracking={-0.02}>
        AgriDirect
      </Text>
    </Pressable>
  );
}

// Web (760 px and wider): logo, nav links as pills, then the icons.
export function WebHeader() {
  const { t } = useTranslation();
  const go = useGo();
  const active = (useSegments() as string[])[1] ?? 'home';
  return (
    <View style={styles.web}>
      <Brand iconSize={26} textSize={19} />
      <View style={styles.links}>
        {buyerNav.map((item) => {
          const on = item.key === active;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="link"
              accessibilityState={{ selected: on }}
              onPress={() => go(item.path)}
              style={[styles.link, on && styles.linkOn]}
            >
              <Text size={14} weight={600} color={on ? colors.primaryLightText : colors.textSecondary}>
                {t(`nav.${item.key}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <BarActions size={38} />
    </View>
  );
}

// Phone: a slim bar with the logo and the icons.
export function PhoneBar() {
  return (
    <View style={styles.phone}>
      <Brand iconSize={22} textSize={16} />
      <BarActions size={34} />
    </View>
  );
}

const styles = StyleSheet.create({
  web: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 28,
    height: layout.headerWeb,
    paddingHorizontal: 32,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  phone: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, cursor: 'pointer' },
  links: { flexDirection: 'row', gap: 4, flex: 1 },
  link: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    justifyContent: 'center',
    cursor: 'pointer',
  },
  linkOn: { backgroundColor: colors.primaryLight },
});
