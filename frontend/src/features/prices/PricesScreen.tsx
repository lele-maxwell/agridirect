import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { Page } from '../../components/Page';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useLang } from '../../hooks/useFormat';
import { usePrices } from '../../hooks/useMarketPrices';
import { useBreakpoint } from '../../theme/useBreakpoint';
import { PriceTable } from './PriceTable';

// Market prices: indicative prices the team types in, each with its market, unit and date.
export function PricesScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const prices = usePrices();
  const { isWeb } = useBreakpoint();

  return (
    <Page>
      <Wrap style={styles.wrap}>
        <Text accessibilityRole="header" size={24} weight={800} tracking={-0.01}>
          {t('prices.title')}
        </Text>
        <Text size={14} muted style={styles.lead}>
          {t('prices.lead')}
        </Text>
        {prices.isPending ? <StateNotice kind="loading" /> : null}
        {prices.isError ? <StateNotice kind="error" onRetry={() => void prices.refetch()} /> : null}
        {prices.data && prices.data.length === 0 ? (
          <Text size={14} muted>
            {t('prices.empty')}
          </Text>
        ) : null}
        {prices.data && prices.data.length > 0 ? (
          <>
            <PriceTable prices={prices.data} lang={lang} />
            {isWeb ? null : (
              <Text size={12} muted style={styles.note}>
                {t('prices.swipe')}
              </Text>
            )}
            <Text size={12} muted style={styles.note}>
              {t('prices.note')}
            </Text>
          </>
        ) : null}
      </Wrap>
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 24, paddingBottom: 32 },
  lead: { marginTop: 6, marginBottom: 18, lineHeight: 21 },
  note: { marginTop: 12, lineHeight: 18 },
});
