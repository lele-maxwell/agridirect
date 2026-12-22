import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiAlert } from '../../api/types';
import { Button } from '../../components/Button';
import { Text } from '../../components/Text';
import { colors } from '../../theme/colors';
import { dayMonth } from '../sell/bundle/format';

export const isBundleAlert = (a: ApiAlert) => a.kind.startsWith('bundle_');

// Extra space in Alerts: running, ending soon, or listings paused because it ended.
export function BundleAlert({ alert, onMore }: { alert: ApiAlert; onMore: () => void }) {
  const { t, i18n } = useTranslation();
  const date = dayMonth(alert.until, i18n.language);
  const count = alert.count ?? 0;
  const active = alert.kind === 'bundle_active';
  const detail =
    alert.kind === 'bundle_soon' && count === 0 ? 'alerts.bundle_soon_none' : `alerts.${alert.kind}_text`;
  return (
    <View style={styles.box}>
      <Text size={15} weight={800} color={active ? colors.primaryLightText : colors.warning}>
        {t(`alerts.${alert.kind}`, { date, count })}
      </Text>
      <Text size={14} style={styles.text}>
        {t(detail, { date, count })}
      </Text>
      {active ? null : (
        <Button
          label={t('sell.bundle.getMore')}
          variant="smallPrimary"
          height={44}
          size={14}
          onPress={onMore}
          style={styles.button}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 4 },
  text: { lineHeight: 21 },
  button: { marginTop: 8, alignSelf: 'flex-start' },
});
