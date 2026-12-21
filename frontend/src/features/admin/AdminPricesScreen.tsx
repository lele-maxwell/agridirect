import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import type { ApiPrice } from '../../api/types';
import { Button } from '../../components/Button';
import { Chips } from '../../components/Chips';
import { Icon } from '../../components/Icon';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useToast } from '../../components/Toast';
import { useLang } from '../../hooks/useFormat';
import { useAdminPrices, useSavePrice } from '../../hooks/useMarketPrices';
import { formatXAF } from '../../i18n/format';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { AdminPage } from './AdminPage';

const units = ['kg', 'tonne', 'bag', 'crate', 'bunch'];

// More > Market prices: tap a produce, type its price, unit and market, Save. Clear removes the price.
export function AdminPricesScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const toast = useToast();
  const prices = useAdminPrices(true);
  const save = useSavePrice();
  const [open, setOpen] = useState<string | null>(null);
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('kg');
  const [market, setMarket] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  const name = (p: ApiPrice) => t(`category.${p.slug}`, { defaultValue: p.name[lang] });
  const setCount = prices.data?.filter((p) => p.price !== null).length ?? 0;

  const openRow = (p: ApiPrice) => {
    setProblem(null);
    if (open === p.slug) return setOpen(null);
    setOpen(p.slug);
    setPrice(p.price !== null ? String(p.price) : '');
    setUnit(p.unit ?? 'kg');
    setMarket(p.market ?? '');
  };

  const send = (slug: string, clear: boolean) => {
    const n = Number(price);
    if (!clear && (!Number.isInteger(n) || n < 1)) return setProblem('price');
    if (!clear && market.trim().length < 2) return setProblem('market');
    setProblem(null);
    save.mutate(
      { slug, price: clear ? null : n, unit, market: market.trim() },
      {
        onSuccess: () => {
          setOpen(null);
          toast(t(clear ? 'admin.prices.cleared' : 'admin.prices.saved'));
        },
        onError: () => setProblem('failed'),
      },
    );
  };

  return (
    <AdminPage
      title={t('admin.more.prices')}
      lead={prices.data ? t('admin.prices.count', { set: setCount, total: prices.data.length }) : undefined}
    >
      <View style={styles.column}>
        {prices.isPending ? <StateNotice kind="loading" /> : null}
        {prices.isError ? <StateNotice kind="error" onRetry={() => void prices.refetch()} /> : null}
        {prices.data ? (
          <View style={styles.list}>
            {prices.data.map((p, i) => (
              <View key={p.slug} style={i > 0 && styles.divider}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open === p.slug }}
                  onPress={() => openRow(p)}
                  style={styles.row}
                >
                  <View style={styles.name}>
                    <Text size={15} weight={700}>
                      {name(p)}
                    </Text>
                    {p.market ? (
                      <Text size={12} muted>
                        {p.market}
                      </Text>
                    ) : null}
                  </View>
                  <Text size={14} weight={p.price === null ? 500 : 800} muted={p.price === null}>
                    {p.price === null ? t('admin.prices.notSet') : `${formatXAF(p.price, lang)} / ${p.unit}`}
                  </Text>
                  <Icon
                    name={open === p.slug ? 'chevronDown' : 'chevronRight'}
                    size={16}
                    color={colors.muted}
                  />
                </Pressable>
                {open === p.slug ? (
                  <View style={styles.form}>
                    <TextInput
                      accessibilityLabel={t('admin.prices.price')}
                      placeholder={t('admin.prices.price')}
                      placeholderTextColor={colors.muted}
                      keyboardType="numeric"
                      value={price}
                      onChangeText={(v) => setPrice(v.replace(/[^0-9]/g, ''))}
                      maxLength={9}
                      style={styles.input}
                    />
                    <Chips
                      label={t('admin.prices.unit')}
                      value={unit}
                      options={units.map((u) => ({ value: u, label: u }))}
                      onChange={setUnit}
                    />
                    <TextInput
                      accessibilityLabel={t('admin.prices.market')}
                      placeholder={t('admin.prices.marketHint')}
                      placeholderTextColor={colors.muted}
                      value={market}
                      onChangeText={setMarket}
                      maxLength={60}
                      style={styles.input}
                    />
                    {problem ? (
                      <Text size={13} weight={700} color={colors.danger} accessibilityRole="alert">
                        {t(`admin.prices.problem_${problem}`)}
                      </Text>
                    ) : null}
                    <View style={styles.buttons}>
                      <Button
                        label={t('admin.prices.save')}
                        variant="smallPrimary"
                        disabled={save.isPending}
                        onPress={() => send(p.slug, false)}
                      />
                      {p.price !== null ? (
                        <Button
                          label={t('admin.prices.clear')}
                          variant="small"
                          disabled={save.isPending}
                          onPress={() => send(p.slug, true)}
                        />
                      ) : null}
                    </View>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: 660, alignSelf: 'center' },
  list: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
    cursor: 'pointer',
  },
  name: { flex: 1 },
  form: { gap: 12, paddingHorizontal: 18, paddingBottom: 16 },
  input: {
    height: 46,
    paddingHorizontal: 16,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.white,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
  },
  buttons: { flexDirection: 'row', gap: 10 },
});
