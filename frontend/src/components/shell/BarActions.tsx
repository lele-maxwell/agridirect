import { usePathname, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { useGo } from '../../hooks/useGo';
import { useLang } from '../../hooks/useFormat';
import { useOnline } from '../../hooks/useOnline';
import { setLanguage } from '../../i18n';
import { colors } from '../../theme/colors';
import { Icon } from '../Icon';
import { Text } from '../Text';
import { IconButton } from './IconButton';

// Notifications, My list, online status and the language switch: the same icons on web and phone.
export function BarActions({ size }: { size: number }) {
  const { t } = useTranslation();
  const go = useGo();
  const router = useRouter();
  const pathname = usePathname();
  const lang = useLang();
  const online = useOnline();

  const switchLanguage = () => {
    const next = lang === 'en' ? 'fr' : 'en';
    void setLanguage(next);
    router.replace(pathname.replace(/^\/(en|fr)(?=\/|$)/, `/${next}`) as never);
  };

  return (
    <View style={styles.row}>
      <IconButton label={t('bar.notifications')} size={size} onPress={() => go('/alerts')}>
        <Icon name="bell" size={17} />
      </IconButton>
      <IconButton label={t('bar.myList')} size={size} onPress={() => go('/list')}>
        <Icon name="cart" size={17} />
      </IconButton>
      <IconButton label={online ? t('bar.online') : t('bar.offline')} size={size}>
        <Icon
          name="wifi"
          size={18}
          strokeWidth={2.2}
          color={online ? colors.online : colors.offline}
          slash={online ? 'transparent' : colors.offline}
        />
      </IconButton>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('bar.language')}
        onPress={switchLanguage}
        style={[styles.lang, { height: size }]}
      >
        <Icon name="globe" size={16} strokeWidth={1.9} />
        <Text size={12} weight={700}>
          {lang.toUpperCase()}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 0 },
  lang: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4, cursor: 'pointer' },
});
