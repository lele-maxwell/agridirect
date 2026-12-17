import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiSellerReview } from '../../api/types';
import { Button } from '../../components/Button';
import { Text } from '../../components/Text';
import { useViewCertificate } from '../../hooks/useSellerMedia';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

// A cooperative's papers on its review card, with the checks to do before approving.
export function CoopDetails({ seller }: { seller: ApiSellerReview }) {
  const { t } = useTranslation();
  const view = useViewCertificate();
  const c = seller.cooperative;
  if (!c) return null;
  const rows: [string, string][] = [
    [t('sell.coop.role'), t(`sell.coop.role_${c.contact_role}`)],
    [t('sell.coop.type'), t(`sell.coop.type_${c.org_type}`)],
    [t('sell.coop.number'), c.registration_number],
    [t('sell.coop.year'), String(c.year_registered)],
    [t('sell.coop.members'), String(c.members)],
    [t('sell.coop.office'), c.head_office],
  ];
  return (
    <View style={styles.box}>
      {rows.map(([label, value]) => (
        <Text key={label} size={13} style={styles.row}>
          <Text size={13} muted>
            {label}:{' '}
          </Text>
          {value}
        </Text>
      ))}
      <Text size={13} weight={700} style={seller.has_certificate ? styles.sent : styles.none}>
        {t(seller.has_certificate ? 'admin.coop.certSent' : 'admin.coop.certNone')}
      </Text>
      {seller.has_certificate ? (
        <>
          <Button
            label={t(view.isPending ? 'admin.coop.opening' : 'admin.coop.view')}
            variant="small"
            height={40}
            disabled={view.isPending}
            style={styles.view}
            onPress={() => view.mutate(seller.id)}
          />
          <Text size={12} muted style={styles.hint}>
            {t('admin.coop.viewHint')}
          </Text>
        </>
      ) : null}
      {view.isError ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t('admin.coop.viewFailed')}
        </Text>
      ) : null}
      <Text size={12} weight={800} style={styles.checkTitle}>
        {t('admin.coop.checkTitle')}
      </Text>
      {(['check1', 'check2', 'check3'] as const).map((k) => (
        <Text key={k} size={12} muted style={styles.check}>
          • {t(`admin.coop.${k}`)}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.softFill, borderRadius: radii.hero, padding: 12, marginTop: 10 },
  row: { marginBottom: 2 },
  sent: { color: colors.verified, marginTop: 6 },
  none: { color: colors.warning, marginTop: 6 },
  view: { marginTop: 8 },
  hint: { marginTop: 4 },
  error: { color: colors.danger, marginTop: 6 },
  checkTitle: { marginTop: 10, marginBottom: 4 },
  check: { lineHeight: 18 },
});
