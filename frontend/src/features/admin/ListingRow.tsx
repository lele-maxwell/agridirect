import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatAmount, formatDate, formatPriceUnit } from '../../api/mapListing';
import type { ApiListingReview, ApiUnit } from '../../api/types';
import { Button } from '../../components/Button';
import { PhotoGallery } from '../../components/PhotoGallery';
import { Text } from '../../components/Text';
import { useCatalog } from '../../hooks/useCatalog';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { useBreakpoint } from '../../theme/useBreakpoint';
import { money } from '../sell/bundle/format';

// One listing in the review queue: photos first, then the facts, then the decision.
export function ListingRow({
  listing: l,
  busy,
  onDecide,
}: {
  listing: ApiListingReview;
  busy: boolean;
  onDecide: (approve: boolean) => void;
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'fr' ? 'fr' : 'en';
  const { isWeb } = useBreakpoint();
  const { categoryLabel } = useCatalog();
  const unit = l.unit as ApiUnit;
  const facts: [string, string][] = [
    [t('admin.quantity'), formatAmount(l.quantity, unit, null, lang)],
    [t('admin.minOrderShort'), formatAmount(l.min_order_qty, unit, null, lang)],
    [
      t('admin.price'),
      l.price === null
        ? t('admin.askPrice')
        : `${money(l.price, lang)} / ${formatPriceUnit(unit, null, lang)}`,
    ],
    [t('sell.listing.until'), formatDate(l.available_until, lang)],
  ];
  return (
    <View style={[styles.card, isWeb ? styles.side : null]}>
      <View style={isWeb ? styles.photos : null}>
        <PhotoGallery photos={l.photos} title={l.title} empty={t('gallery.none')} />
      </View>
      <View style={isWeb ? styles.body : styles.bodyPhone}>
        <Text size={12} weight={700} muted>
          {categoryLabel(l.category)}
        </Text>
        <Text size={18} weight={800} style={styles.name}>
          {l.title}
        </Text>
        <Text size={13} muted>
          {l.seller_name} · {l.town}
        </Text>
        <View style={styles.facts}>
          {facts.map(([label, value]) => (
            <View key={label} style={styles.fact}>
              <Text size={13} muted>
                {label}
              </Text>
              <Text size={13} weight={700} style={styles.value}>
                {value}
              </Text>
            </View>
          ))}
        </View>
        {l.description ? (
          <Text size={13} style={styles.desc}>
            {l.description}
          </Text>
        ) : null}
        <View style={styles.actions}>
          {l.status !== 'active' ? (
            <Button
              label={t('admin.approve')}
              variant="smallPrimary"
              height={44}
              size={14}
              disabled={busy}
              style={styles.action}
              onPress={() => onDecide(true)}
            />
          ) : null}
          {l.status !== 'rejected' ? (
            <Button
              label={t('admin.reject')}
              variant="danger"
              height={44}
              size={14}
              disabled={busy}
              style={styles.action}
              onPress={() => onDecide(false)}
            />
          ) : null}
        </View>
      </View>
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
    marginBottom: 16,
  },
  side: { flexDirection: 'row', gap: 18 },
  photos: { width: '42%' },
  body: { flex: 1, minWidth: 0 },
  bodyPhone: { marginTop: 14 },
  name: { marginTop: 2, marginBottom: 2 },
  facts: { marginTop: 12, borderTopWidth: 1, borderTopColor: colors.divider },
  fact: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  value: { flexShrink: 1, textAlign: 'right' },
  desc: { marginTop: 10, lineHeight: 19 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  action: { flex: 1, paddingHorizontal: 0 },
});
