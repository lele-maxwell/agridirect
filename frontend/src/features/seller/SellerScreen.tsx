import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Grid } from '../../components/Grid';
import { Icon, VerifiedTick, WhatsAppIcon } from '../../components/Icon';
import { Page } from '../../components/Page';
import { Pill } from '../../components/Pill';
import { ProductCard } from '../../components/ProductCard';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useGo, useGoBack } from '../../hooks/useGo';
import { useSeller, useSellerListings } from '../../hooks/useListings';
import { colors } from '../../theme/colors';
import { useBreakpoint } from '../../theme/useBreakpoint';
import { SellerAvatar } from '../produce/SellerHits';
import { useContactFlow } from '../contact/useContactFlow';
import { NotFound } from '../soon/NotFound';

function Stat({ children }: { children: React.ReactNode }) {
  return (
    <Pill background={colors.divider} padH={12} padV={6}>
      <Text size={12} color={colors.textSecondary}>
        {children}
      </Text>
    </Pill>
  );
}

// A seller's public shop: who they are, how to reach them, and their produce.
export function SellerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: seller, isPending, notFound, refetch } = useSeller(String(id));
  const { data: listings = [] } = useSellerListings(String(id));
  const { t } = useTranslation();
  const go = useGo();
  const back = useGoBack('/produce');
  const { isWeb } = useBreakpoint();
  const contact = useContactFlow({ sellerId: String(id) }, seller?.name ?? '');

  if (!seller) {
    if (notFound) return <NotFound message={t('seller.notFound')} />;
    return (
      <Page>
        <Wrap style={styles.wrap}>
          <StateNotice kind={isPending ? 'loading' : 'error'} onRetry={refetch} />
        </Wrap>
      </Page>
    );
  }
  const bold = (value: string) => (
    <Text size={12} weight={700} color={colors.textSecondary}>
      {value}
    </Text>
  );

  return (
    <Page>
      <Wrap style={styles.wrap}>
        <Button
          label={t('common.back')}
          variant="small"
          icon={<Icon name="chevronLeft" size={14} strokeWidth={2.2} />}
          onPress={back}
          style={styles.back}
        />
        <Card style={styles.card}>
          <View style={styles.top}>
            <View style={styles.who}>
              <SellerAvatar seller={seller} size={64} fontSize={21} />
              <View style={styles.whoText}>
                <Text accessibilityRole="header" size={22} weight={800}>
                  {seller.name}
                </Text>
                <Text size={13} muted style={styles.sub}>
                  {seller.type} · {seller.town}, {seller.regionName}
                </Text>
                <Pill
                  color={colors.text}
                  background={colors.white}
                  borderColor={colors.border}
                  padH={9}
                  padV={3}
                  style={styles.badge}
                >
                  <VerifiedTick />
                  <Text size={11} weight={600}>
                    {seller.badge}
                  </Text>
                </Pill>
              </View>
            </View>
            <View style={styles.contact}>
              <Button
                label={t('listing.call')}
                variant="secondary"
                height={46}
                size={14}
                icon={<Icon name="call" size={20} color={colors.primary} strokeWidth={2.2} />}
                onPress={() => contact.start('call')}
                style={styles.flex}
              />
              <Button
                label={t('listing.whatsapp')}
                variant="whatsapp"
                height={46}
                size={14}
                icon={<WhatsAppIcon />}
                onPress={() => contact.start('whatsapp')}
                style={styles.flex}
              />
            </View>
          </View>
          <Text size={14} color={colors.textSecondary} line={1.55} style={styles.about}>
            {seller.about}
          </Text>
          <View style={styles.stats}>
            <Stat>
              {bold(String(seller.activeListings))} {t('seller.activeListings')}
            </Stat>
            <Stat>
              {t('seller.since')} {bold(seller.since)}
            </Stat>
            <Stat>
              {t('seller.replies')} {bold(seller.reply)}
            </Stat>
          </View>
        </Card>
        <Text accessibilityRole="header" size={18} weight={800} style={styles.produceTitle}>
          {t('seller.produceFrom')}
        </Text>
        <Grid columns={isWeb ? 3 : 2} gap={isWeb ? 18 : 12}>
          {listings.map((l) => (
            <ProductCard key={l.id} listing={l} layout="shop" onPress={() => go(`/listing/${l.id}`)} />
          ))}
        </Grid>
      </Wrap>
      {contact.sheet}
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 14, paddingBottom: 28 },
  back: { alignSelf: 'flex-start', marginBottom: 12 },
  card: { padding: 20 },
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  who: { flexDirection: 'row', gap: 14, alignItems: 'center', flexShrink: 1 },
  whoText: { flexShrink: 1 },
  sub: { marginTop: 3 },
  badge: { marginTop: 6 },
  contact: { flexDirection: 'row', gap: 10, flexGrow: 0, flexShrink: 1, flexBasis: 320, minWidth: 240 },
  flex: { flex: 1 },
  about: { marginTop: 14, maxWidth: 720 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  produceTitle: { paddingTop: 22, paddingBottom: 12 },
});
