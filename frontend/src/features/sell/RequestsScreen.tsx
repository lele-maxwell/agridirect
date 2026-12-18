import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatAge } from '../../api/mapListing';
import { Button } from '../../components/Button';
import { Page } from '../../components/Page';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useAuth } from '../../auth/AuthProvider';
import { useGo } from '../../hooks/useGo';
import { useLang } from '../../hooks/useFormat';
import { useMyRequests } from '../../hooks/useMyListings';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { ComingSoon } from '../soon/ComingSoon';
import { sentAt } from './requestTime';

// "Buyer requests": who tapped Call or WhatsApp on this seller's produce. No buyer phone numbers.
export function RequestsScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const auth = useAuth();
  const go = useGo();
  const requests = useMyRequests(auth.status === 'signedIn');

  if (!auth.available) return <ComingSoon />;
  return (
    <Page>
      <Wrap style={styles.wrap}>
        <Text accessibilityRole="header" size={24} weight={800}>
          {t('sell.requests.title')}
        </Text>
        <Text size={13} muted style={styles.lead}>
          {t('sell.requests.note')}
        </Text>
        {auth.status === 'signedOut' ? <Text size={14}>{t('sell.listing.signInFirst')}</Text> : null}
        {requests.isPending && auth.status === 'signedIn' ? <StateNotice kind="loading" /> : null}
        {requests.isError && !requests.data ? (
          <StateNotice kind="error" onRetry={() => void requests.refetch()} />
        ) : null}
        {requests.data?.length === 0 ? (
          <Text size={13} muted style={styles.empty}>
            {t('sell.requests.empty')}
          </Text>
        ) : null}
        {requests.data?.map((r) => (
          <View key={r.id} style={styles.card}>
            <Text size={16} weight={800}>
              {r.buyer_name}
            </Text>
            <Text size={14} style={styles.line}>
              {t(r.channel === 'call' ? 'sell.requests.called' : 'sell.requests.whatsapp')}
            </Text>
            <Text size={13} muted style={styles.line}>
              {r.listing_title ?? t('sell.requests.shopPage')} · {formatAge(sentAt(r.created_at), lang)}
            </Text>
          </View>
        ))}
        <Button
          label={t('sell.requests.back')}
          variant="secondary"
          style={styles.back}
          onPress={() => go('/sell')}
        />
      </Wrap>
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 24, paddingBottom: 32, maxWidth: 960 },
  lead: { marginTop: 4, marginBottom: 16, lineHeight: 19 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  line: { marginTop: 3 },
  empty: {
    textAlign: 'center',
    padding: 22,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    borderRadius: radii.hero,
    backgroundColor: colors.white,
  },
  back: { marginTop: 8 },
});
