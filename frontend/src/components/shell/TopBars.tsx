import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useGo } from '../../hooks/useGo';
import { colors } from '../../theme/colors';
import { layout, radii } from '../../theme/tokens';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { BarActions } from './BarActions';
import { useShellNav } from './useShellNav';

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

export function Badge({ n }: { n: number }) {
  return (
    <View style={styles.badge}>
      <Text size={11} weight={800} color={colors.white}>
        {String(n)}
      </Text>
    </View>
  );
}

// Web (760 px and wider): logo, nav links as pills, then the icons.
export function WebHeader() {
  const { t } = useTranslation();
  const go = useGo();
  const { items, active } = useShellNav();
  return (
    <View style={styles.web}>
      <Brand iconSize={26} textSize={19} />
      <View style={styles.links}>
        {items.map((item) => {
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
              {item.badge ? <Badge n={item.badge} /> : null}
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
  badge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    justifyContent: 'center',
    cursor: 'pointer',
  },
  linkOn: { backgroundColor: colors.primaryLight },
});
