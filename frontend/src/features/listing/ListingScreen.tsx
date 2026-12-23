import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Icon, VerifiedTick, WhatsAppIcon } from '../../components/Icon';
import { Page } from '../../components/Page';
import { PhotoGallery } from '../../components/PhotoGallery';
import { Pill } from '../../components/Pill';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useToast } from '../../components/Toast';
import { Wrap } from '../../components/Wrap';
import { useGo, useGoBack } from '../../hooks/useGo';
import { useListing } from '../../hooks/useListings';
import { useCatalog } from '../../hooks/useCatalog';
import { useRecordView } from '../../hooks/useRecordView';
import { usePrice } from '../../hooks/useFormat';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { useBreakpoint } from '../../theme/useBreakpoint';
import type { Listing } from '../listings/types';
import { useContactFlow } from '../contact/useContactFlow';
import { useReportFlow } from '../report/useReportFlow';
import type { Channel } from '../contact/links';
import { NotFound } from '../soon/NotFound';
import { SellerAvatar } from '../produce/SellerHits';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card radius={radii.stat} style={styles.stat}>
      <Text size={11} weight={600} muted>
        {label}
      </Text>
      <Text size={16} weight={800} style={styles.statValue}>
        {value}
      </Text>
    </Card>
  );
}

function ContactButtons({
  onContact,
  compact,
}: {
  onContact: (channel: Channel) => void;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.contact}>
      <Button
        label={compact ? t('listing.call') : t('listing.callSeller')}
        variant="secondary"
        icon={<Icon name="call" size={20} color={colors.primary} strokeWidth={2.2} />}
        onPress={() => onContact('call')}
        style={styles.call}
      />
      <Button
        label={compact ? t('listing.whatsapp') : t('listing.whatsappSeller')}
        variant="whatsapp"
        icon={<WhatsAppIcon />}
        onPress={() => onContact('whatsapp')}
        style={styles.whatsapp}
      />
    </View>
  );
}

function Details({
  listing,
  onContact,
  onReport,
}: {
  listing: Listing;
  onContact: (c: Channel) => void;
  onReport: () => void;
}) {
  const { t } = useTranslation();
  const go = useGo();
  const toast = useToast();
  const { isPhone } = useBreakpoint();
  const { categoryLabel } = useCatalog();
  const price = usePrice(listing);
  const soon = () => toast(t('soon.contact'));
  const seller = listing.seller;
  return (
    <View style={styles.details}>
      <View style={styles.pills}>
        <Pill size={12} color={colors.primaryLightText} background={colors.primaryLight} padH={10} padV={4}>
          {categoryLabel(listing.category)}
        </Pill>
        {listing.grade ? (
          <Pill
            size={12}
            weight={500}
            color={colors.textSecondary}
            background={colors.divider}
            padH={10}
            padV={4}
          >
            {listing.grade}
          </Pill>
        ) : null}
        <Pill
          size={12}
          weight={500}
          color={colors.textSecondary}
          background={colors.divider}
          padH={10}
          padV={4}
        >
          {t('listing.updatedAgo', { when: listing.updated })}
        </Pill>
      </View>
      <Text
        accessibilityRole="header"
        size={isPhone ? 22 : 26}
        weight={800}
        line={1.2}
        tracking={-0.02}
        style={styles.title}
      >
        {listing.title}
      </Text>
      <Text size={14} muted>
        {t('listing.region', { town: listing.seller.town, region: listing.seller.regionName })}
      </Text>
      <View style={styles.stats}>
        <Stat label={t('common.availableNow')} value={listing.qty} />
        <Stat label={t('common.minOrder')} value={listing.min} />
        <Stat label={t('common.availableUntil')} value={listing.until} />
        <Stat
          label={t('common.price')}
          value={price ? `${price.amount} ${price.unit}` : t('common.askSeller')}
        />
      </View>
      <Text accessibilityRole="header" size={15} weight={700} style={styles.about}>
        {t('listing.about')}
      </Text>
      <Text size={14} color={colors.textSecondary} line={1.55}>
        {listing.desc}
      </Text>
      {listing.pickup ? (
        <Text size={13} color={colors.textSecondary} style={styles.pickup}>
          <Text size={13} weight={700} color={colors.textSecondary}>
            {t('listing.pickup')}
          </Text>{' '}
          {listing.pickup}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={seller.shortName}
        onPress={() => go(`/seller/${seller.id}`)}
      >
        <Card style={styles.sellerCard}>
          <SellerAvatar seller={seller} />
          <View style={styles.sellerText}>
            <Text size={14} weight={700}>
              {seller.name}
            </Text>
            <View style={styles.sellerSub}>
              <Text size={12} muted>
                {seller.type} ·
              </Text>
              <VerifiedTick />
              <Text size={12} muted>
                {seller.badge}
              </Text>
            </View>
          </View>
          <Icon name="chevronRight" size={18} color={colors.muted} />
        </Card>
      </Pressable>
      <Button label={t('listing.addToList')} variant="secondary" onPress={soon} style={styles.addToList} />
      {isPhone ? null : <ContactButtons onContact={onContact} />}
      <Text size={12} muted style={styles.saved}>
        {t('listing.saved')}
      </Text>
      <Text size={12} muted line={1.5} style={styles.disclaimer}>
        {t('listing.disclaimer')}{' '}
        <Text
          size={12}
          weight={700}
          color={colors.primary}
          onPress={onReport}
          accessibilityRole="button"
          style={styles.link}
        >
          {t('listing.report')}
        </Text>
      </Text>
    </View>
  );
}

// One listing: photo, facts, seller, and Call / WhatsApp (in a bar under the page on a phone).
export function ListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: listing, isPending, notFound, refetch } = useListing(String(id));
  const { t } = useTranslation();
  const back = useGoBack('/produce');
  const contact = useContactFlow({ listingId: String(id) }, listing?.title ?? '');
  const report = useReportFlow(String(id));
  const { isWeb, isPhone } = useBreakpoint();
  useRecordView(String(id), Boolean(listing));

  if (!listing) {
    if (notFound) return <NotFound message={t('listing.notFound')} />;
    return (
      <Page>
        <Wrap style={styles.wrap}>
          <StateNotice kind={isPending ? 'loading' : 'error'} onRetry={refetch} />
        </Wrap>
      </Page>
    );
  }
  const footer = isPhone ? (
    <View style={styles.bar}>
      <ContactButtons compact onContact={contact.start} />
    </View>
  ) : undefined;

  return (
    <Page footer={footer}>
      <Wrap style={styles.wrap}>
        <Button
          label={t('common.back')}
          variant="small"
          icon={<Icon name="chevronLeft" size={14} strokeWidth={2.2} />}
          onPress={back}
          style={styles.back}
        />
        <View style={[styles.split, isWeb && styles.splitWeb]}>
          <View style={[styles.half, isWeb && styles.halfWeb]}>
            <PhotoGallery
              photos={listing.photos}
              title={listing.title}
              empty={listing.title}
              radius={radii.detailPhoto}
            >
              {listing.demo ? (
                <Pill
                  color={colors.text}
                  background="rgba(255,255,255,.92)"
                  padH={10}
                  padV={4}
                  style={styles.demo}
                >
                  {t('listing.demoOnly')}
                </Pill>
              ) : null}
            </PhotoGallery>
          </View>
          <View style={[styles.half, isWeb && styles.halfWeb]}>
            <Details listing={listing} onContact={contact.start} onReport={report.start} />
          </View>
        </View>
      </Wrap>
      {contact.sheet}
      {report.sheet}
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 14, paddingBottom: 20 },
  back: { alignSelf: 'flex-start', marginBottom: 12 },
  split: { gap: 16 },
  splitWeb: { flexDirection: 'row', gap: 32, alignItems: 'flex-start' },
  half: { minWidth: 0 },
  halfWeb: { flex: 1 },
  demo: { position: 'absolute', bottom: 12, left: 12 },
  details: { width: '100%' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  title: { marginTop: 12, marginBottom: 4 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  stat: { flexBasis: '48%', flexGrow: 1, padding: 12 },
  statValue: { marginTop: 3 },
  about: { marginTop: 20, marginBottom: 6 },
  pickup: { marginTop: 10 },
  sellerCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, padding: 12 },
  sellerText: { flex: 1, minWidth: 0 },
  sellerSub: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2, flexWrap: 'wrap' },
  addToList: { marginTop: 16 },
  contact: { flexDirection: 'row', gap: 10, marginTop: 10 },
  call: { flex: 1 },
  whatsapp: { flex: 1.4 },
  saved: { marginTop: 14 },
  disclaimer: { marginTop: 10, marginBottom: 6 },
  link: { textDecorationLine: 'underline' },
  bar: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
});
