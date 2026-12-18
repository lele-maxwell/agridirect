import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiReport } from '../../api/types';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Text } from '../../components/Text';
import type { ReportAction } from '../../hooks/useAdminReports';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { formatDate } from '../../api/mapListing';
import { useLang } from '../../hooks/useFormat';

const statusColor: Record<ApiReport['status'], string> = {
  open: colors.warning,
  dismissed: colors.textSecondary,
  listing_hidden: colors.danger,
  seller_suspended: colors.danger,
};

// "Looks fake or suspicious ×2, Something else": each reason once, with how many.
function tally(reasons: string[]): [string, number][] {
  const counts = new Map<string, number>();
  reasons.forEach((r) => counts.set(r, (counts.get(r) ?? 0) + 1));
  return [...counts.entries()];
}

// One reported listing: how many reports and why, and the three things the team can do.
export function ReportCard({
  report,
  busy,
  onAct,
}: {
  report: ApiReport;
  busy: boolean;
  onAct: (action: ReportAction, reason?: string) => void;
}) {
  const { t } = useTranslation();
  const lang = useLang();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const ready = reason.trim().length >= 3;
  return (
    <View style={styles.card}>
      <Text size={16} weight={800}>
        {report.title}
      </Text>
      <Text size={13} muted>
        {t('admin.reports.seller', { name: report.seller_name })} ·{' '}
        {t('admin.reports.count', { count: report.count })} · {formatDate(report.last_at, lang)}
      </Text>
      {tally(report.reasons).map(([r, n]) => (
        <Text key={r} size={13} style={styles.reason}>
          • {t(`report.reason_${r}`)}
          {n > 1 ? ` ×${n}` : ''}
        </Text>
      ))}
      <Text size={12} muted style={styles.reason}>
        {t('admin.reports.by', { names: [...new Set(report.reporters)].join(', ') })}
      </Text>
      <Text size={13} weight={700} style={[styles.status, { color: statusColor[report.status] }]}>
        {t(`admin.reports.status_${report.status}`)}
      </Text>
      {report.status === 'open' ? (
        asking ? (
          <View style={styles.action}>
            <Field
              label={t('admin.reports.suspendReason')}
              hint={t('admin.reasonHint')}
              value={reason}
              onChangeText={setReason}
              maxLength={300}
              multiline
            />
            <Button
              label={t('admin.reports.suspendSend')}
              variant="danger"
              height={40}
              disabled={busy || !ready}
              onPress={() => {
                onAct('suspend', reason.trim());
                setAsking(false);
                setReason('');
              }}
            />
            <Button
              label={t('admin.cancel')}
              variant="small"
              height={40}
              style={styles.action}
              onPress={() => setAsking(false)}
            />
          </View>
        ) : (
          <>
            <Button
              label={t('admin.reports.hide')}
              variant="smallPrimary"
              disabled={busy}
              style={styles.action}
              onPress={() => onAct('hide')}
            />
            <Button
              label={t('admin.reports.dismiss')}
              variant="small"
              height={40}
              disabled={busy}
              style={styles.action}
              onPress={() => onAct('dismiss')}
            />
            <Button
              label={t('admin.reports.suspend')}
              variant="danger"
              height={40}
              disabled={busy || report.seller_status !== 'active'}
              style={styles.action}
              onPress={() => setAsking(true)}
            />
          </>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  reason: { marginTop: 4 },
  status: { marginTop: 8 },
  action: { marginTop: 10 },
});
