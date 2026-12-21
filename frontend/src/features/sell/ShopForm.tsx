import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiProfile } from '../../api/types';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { SelectPill, type SelectOption } from '../../components/SelectPill';
import { Sheet } from '../../components/Sheet';
import { Text } from '../../components/Text';
import { useCatalog } from '../../hooks/useCatalog';
import { useToast } from '../../components/Toast';
import { tripStore, WELCOMED_KEY } from '../../auth/storage';
import { useEditShop } from '../../hooks/useSeller';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';

// An approved seller changes the shop name or the place. The page says up front, and asks again
// before sending, that a change needs the team's check and hides the produce until then.
export function ShopForm({ profile, onDone }: { profile: ApiProfile; onDone: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const edit = useEditShop();
  const [name, setName] = useState(profile.display_name ?? profile.full_name);
  const [region, setRegion] = useState(profile.region ?? 'west');
  const [town, setTown] = useState(profile.town ?? '');
  const [asking, setAsking] = useState(false);
  const [missing, setMissing] = useState(false);

  const catalog = useCatalog();
  const options: SelectOption<string>[] = catalog.regions.map((r) => ({ value: r.slug, label: r.label }));
  const changed =
    name.trim() !== (profile.display_name ?? profile.full_name) ||
    town.trim() !== (profile.town ?? '') ||
    region !== (profile.region ?? 'west');

  const save = () => {
    if (name.trim().length < 2 || town.trim().length < 2) return setMissing(true);
    setMissing(false);
    if (!changed) return onDone();
    setAsking(true);
  };
  const send = () =>
    edit.mutate(
      { display_name: name.trim(), region, town: town.trim() },
      {
        onSuccess: () => {
          setAsking(false);
          tripStore.set(WELCOMED_KEY, '1'); // an existing seller does not need the first steps
          toast(t('sell.shop.sent'));
          onDone();
        },
        onError: () => setAsking(false),
      },
    );

  return (
    <>
      <View style={styles.notice}>
        <Text size={14} weight={800}>
          {t('sell.shop.warnTitle')}
        </Text>
        <Text size={14} style={styles.noticeText}>
          {t('sell.shop.warn')}
        </Text>
      </View>
      <Field label={t('sell.register.farmName')} value={name} onChangeText={setName} maxLength={80} />
      <View style={styles.region}>
        <Text size={13} weight={700} style={styles.regionLabel}>
          {t('sell.register.region')}
        </Text>
        <SelectPill label={t('sell.register.region')} value={region} options={options} onChange={setRegion} />
      </View>
      <Field label={t('sell.register.town')} value={town} onChangeText={setTown} maxLength={80} />
      {changed ? (
        <Text size={13} weight={700} style={styles.review}>
          {t('sell.shop.willReview')}
        </Text>
      ) : null}
      {missing ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t('sell.shop.missing')}
        </Text>
      ) : null}
      {edit.isError ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t('sell.listing.failed')}
        </Text>
      ) : null}
      <Button label={t('sell.shop.save')} disabled={edit.isPending} onPress={save} />
      <Button label={t('admin.cancel')} variant="secondary" style={styles.second} onPress={onDone} />
      <Sheet visible={asking} onClose={() => setAsking(false)} title={t('sell.shop.confirmTitle')}>
        <Text size={14} style={styles.confirmText}>
          {t('sell.shop.confirmText')}
        </Text>
        <Button label={t('sell.shop.send')} disabled={edit.isPending} onPress={send} />
        <Button
          label={t('sell.shop.keep')}
          variant="secondary"
          style={styles.second}
          onPress={() => setAsking(false)}
        />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  notice: {
    backgroundColor: colors.softFill,
    borderRadius: radii.hero,
    padding: 14,
    marginBottom: 18,
  },
  noticeText: { marginTop: 4, lineHeight: 21 },
  region: { marginBottom: 16, alignItems: 'flex-start' },
  regionLabel: { marginBottom: 6 },
  review: { color: colors.warning, marginBottom: 12 },
  error: { color: colors.danger, marginBottom: 12 },
  second: { marginTop: 10 },
  confirmText: { marginBottom: 16, lineHeight: 21 },
});
