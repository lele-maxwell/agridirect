import type { TFunction } from 'i18next';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatAge } from '../../api/mapListing';
import type { ApiAlert } from '../../api/types';
import { useAuth } from '../../auth/AuthProvider';
import { Page } from '../../components/Page';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { unseenCount, useAlerts, useMarkAlertsSeen } from '../../hooks/useAlerts';
import { useLang } from '../../hooks/useFormat';
import { useMe } from '../../hooks/useMe';
import { isSellerRole } from '../../components/shell/nav';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { BundleSheet } from '../sell/bundle/BundleSheet';
import { sentAt } from '../sell/requestTime';
import { ComingSoon } from '../soon/ComingSoon';
import { BundleAlert, isBundleAlert } from './BundleAlert';

function line(a: ApiAlert, t: TFunction): string {
  const title = a.title ?? t('alerts.noTitle');
  if (a.kind === 'update') return t('alerts.update', { title });
  if (a.kind === 'request')
    return t(`alerts.request_${a.detail === 'call' ? 'call' : 'whatsapp'}`, { who: a.who, title });
  return t(`alerts.${a.kind}`, { title });
}

// A seller's Alerts: who contacted them and which listings need them. Buyers see "coming soon".
export function AlertsScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const auth = useAuth();
  const me = useMe();
  const seller = auth.status === 'signedIn' && isSellerRole(me.data?.profile?.role);
  const alerts = useAlerts(seller);
  const mark = useMarkAlertsSeen();
  const [more, setMore] = useState(false);
  // What was new when the page opened stays highlighted while it is read.
  const [opened, setOpened] = useState<string | null | undefined>(undefined);
  if (alerts.data && opened === undefined) setOpened(alerts.data.seen_at);
  const fresh = unseenCount(alerts.data);
  useEffect(() => {
    if (seller && alerts.isSuccess && fresh > 0 && !mark.isPending) mark.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seller, alerts.isSuccess, fresh]);

  if (!seller) return <ComingSoon />;
  const since = opened ? Date.parse(sentAt(opened)) : 0;
  return (
    <Page>
      <Wrap style={styles.wrap}>
        <Text accessibilityRole="header" size={28} weight={800} tracking={-0.02}>
          {t('nav.alerts')}
        </Text>
        <View style={styles.list}>
          {alerts.isPending ? <StateNotice kind="loading" /> : null}
          {alerts.isError && !alerts.data ? (
            <StateNotice kind="error" onRetry={() => void alerts.refetch()} />
          ) : null}
          {alerts.data?.items.length === 0 ? (
            <Text size={14} muted style={styles.empty}>
              {t('alerts.empty')}
            </Text>
          ) : null}
          {alerts.data?.items.map((a, i) => {
            const isNew = Date.parse(sentAt(a.at)) > since;
            return (
              <View key={`${a.kind}-${a.at}-${i}`} style={[styles.row, isNew && styles.new]}>
                {isBundleAlert(a) ? (
                  <BundleAlert alert={a} onMore={() => setMore(true)} />
                ) : (
                  <View style={styles.text}>
                    <Text size={15} weight={isNew ? 800 : 600}>
                      {line(a, t)}
                    </Text>
                    {a.kind === 'update' ? (
                      <Text size={14} style={styles.body}>
                        {a.detail}
                      </Text>
                    ) : null}
                    <Text size={13} muted>
                      {formatAge(sentAt(a.at), lang)}
                    </Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
        <BundleSheet visible={more} onClose={() => setMore(false)} />
      </Wrap>
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 28, paddingBottom: 40, maxWidth: 760 },
  list: { marginTop: 18, gap: 10 },
  row: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  new: { borderColor: colors.primary },
  text: { gap: 3 },
  body: { lineHeight: 21 },
  empty: {
    textAlign: 'center',
    padding: 22,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    borderRadius: radii.hero,
    backgroundColor: colors.white,
  },
});
