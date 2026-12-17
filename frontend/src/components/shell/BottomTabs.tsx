import { useSegments } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useGo } from '../../hooks/useGo';
import { colors } from '../../theme/colors';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { buyerNav } from './nav';

// Phone only: the fixed bar at the bottom of the top-level pages.
export function BottomTabs() {
  const { t } = useTranslation();
  const go = useGo();
  const active = (useSegments() as string[])[1] ?? 'home';
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {buyerNav.map((item) => {
        const on = item.key === active;
        const ink = on ? colors.primary : colors.inactiveIcon;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => go(item.path)}
            style={styles.tab}
          >
            <Icon name={item.icon} size={22} color={ink} />
            <Text size={11} weight={700} color={ink}>
              {t(`nav.${item.key}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 6,
    paddingHorizontal: 6,
    paddingBottom: 10,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 6, minHeight: 48, cursor: 'pointer' },
});
