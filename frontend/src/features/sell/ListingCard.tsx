import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { smallPhoto } from '../../api/mapListing';
import type { ApiMyListing } from '../../api/types';
import { Icon } from '../../components/Icon';
import { Text } from '../../components/Text';
import { useGo } from '../../hooks/useGo';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { ListingActions } from './ListingActions';
import { ListingStatus } from './ListingStatus';

// One listing: photo, title, quantity, status, an arrow to manage it, and its quick buttons.
export function ListingCard({ listing: l, actions = true }: { listing: ApiMyListing; actions?: boolean }) {
  const { t } = useTranslation();
  const go = useGo();
  return (
    <View style={styles.card}>
      <Pressable accessibilityRole="button" onPress={() => go(`/sell/${l.id}`)} style={styles.top}>
        {l.photos[0] ? (
          <Image
            source={{ uri: smallPhoto(l.photos[0]) }}
            style={styles.thumb}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View style={styles.thumb} />
        )}
        <View style={styles.info}>
          <Text size={17} weight={700}>
            {l.title}
          </Text>
          <Text size={14} muted style={styles.qty}>
            {t(`unit.${l.unit}`, { count: l.quantity, n: l.quantity })}
          </Text>
          <ListingStatus
            status={l.status}
            needsConfirmation={l.needs_confirmation}
            noSpace={l.paused_for_space}
          />
          {l.status === 'active' && l.needs_confirmation && l.team_reminded ? (
            <Text size={13} style={styles.reminded}>
              {t('sell.teamReminded')}
            </Text>
          ) : null}
        </View>
        <Icon name="chevronRight" size={18} color={colors.muted} />
      </Pressable>
      {actions ? <ListingActions listing={l} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 64, height: 64, borderRadius: radii.input, backgroundColor: colors.softFill },
  info: { flex: 1 },
  qty: { marginTop: 3, marginBottom: 4 },
  reminded: { marginTop: 4, color: colors.warning },
});
