import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import type { ApiPrice } from '../../api/types';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { SelectPill, type SelectOption } from '../../components/SelectPill';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useToast } from '../../components/Toast';
import { useLang } from '../../hooks/useFormat';
import { useAddProduct, useAdminPrices, usePublishPrices } from '../../hooks/useMarketPrices';
import { formatXAF } from '../../i18n/format';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { sentAt } from '../sell/requestTime';
import { AdminPage } from './AdminPage';

const UNITS = ['kg', 'tonne', 'bag', 'crate', 'bunch'];
const COLS = [2, 1.7, 1.3, 1.5, 1.5];

interface Draft {
  price?: string;
  unit?: string;
  market?: string;
}

// More > Market prices: one table where every row is editable. Type the new price where it changed,
// press Publish; the date and the change since the last price fill in by themselves.
export function AdminPricesScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const toast = useToast();
  const prices = useAdminPrices(true);
  const publish = usePublishPrices();
  const add = useAddProduct();
  const [source, setSource] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [fresh, setFresh] = useState({ name: '', unit: 'kg', market: '', price: '' });

  const unitOptions: SelectOption<string>[] = UNITS.map((u) => ({
    value: u,
    label: `${t('admin.prices.per')} ${u}`,
  }));
  const name = (p: ApiPrice) => t(`category.${p.slug}`, { defaultValue: p.name[lang] });
  const stamp = (iso: string) =>
    new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(sentAt(iso)));
  const shownSource = source ?? prices.data?.find((p) => p.source)?.source ?? '';
  const setDraft = (slug: string, patch: Draft) =>
    setDrafts((d) => ({ ...d, [slug]: { ...d[slug], ...patch } }));

  // A row goes out when a new price is typed, or when its unit or market changed on a row that has a price.
  const changed = (prices.data ?? []).flatMap((p) => {
    const d = drafts[p.slug];
    if (!d) return [];
    const unit = d.unit ?? p.unit ?? 'kg';
    const market = (d.market ?? p.market ?? '').trim();
    const typed = d.price !== undefined && d.price !== '';
    const edited = p.price !== null && (unit !== p.unit || market !== (p.market ?? ''));
    const price = typed ? Number(d.price) : p.price;
    return typed || edited ? [{ slug: p.slug, price: price ?? 0, unit, market }] : [];
  });

  const send = () => {
    if (shownSource.trim().length < 2) return setProblem('source');
    if (changed.some((r) => !Number.isInteger(r.price) || r.price < 1)) return setProblem('price');
    if (changed.some((r) => r.market.length < 2)) return setProblem('market');
    setProblem(null);
    publish.mutate(
      { source: shownSource.trim(), items: changed },
      {
        onSuccess: () => {
          setDrafts({});
          toast(t('admin.prices.published'));
        },
        onError: () => setProblem('failed'),
      },
    );
  };

  const addProduct = () => {
    const price = Number(fresh.price);
    if (fresh.name.trim().length < 2) return setProblem('name');
    if (!Number.isInteger(price) || price < 1) return setProblem('price');
    if (fresh.market.trim().length < 2) return setProblem('market');
    if (shownSource.trim().length < 2) return setProblem('source');
    setProblem(null);
    add.mutate(
      {
        name: fresh.name.trim(),
        price,
        unit: fresh.unit,
        market: fresh.market.trim(),
        source: shownSource.trim(),
      },
      {
        onSuccess: () => {
          setFresh({ name: '', unit: 'kg', market: '', price: '' });
          toast(t('admin.prices.added'));
        },
        onError: (e) => setProblem(String(e).includes('already_exists') ? 'exists' : 'failed'),
      },
    );
  };

  return (
    <AdminPage title={t('admin.more.prices')} lead={t('admin.prices.lead')}>
      <View style={styles.column}>
        <Field
          label={t('admin.prices.source')}
          placeholder={t('admin.prices.sourceHint')}
          value={shownSource}
          onChangeText={setSource}
          maxLength={80}
        />
        {prices.isPending ? <StateNotice kind="loading" /> : null}
        {prices.isError ? <StateNotice kind="error" onRetry={() => void prices.refetch()} /> : null}
        {prices.data ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.table}>
            <View style={styles.inner}>
              <View style={[styles.row, styles.head]}>
                {['produce', 'market', 'current', 'updated', 'new'].map((h, i) => (
                  <Text key={h} size={13} weight={800} muted style={{ flex: COLS[i] }}>
                    {t(`admin.prices.col_${h}`)}
                  </Text>
                ))}
              </View>
              {prices.data.map((p) => {
                const d = drafts[p.slug] ?? {};
                return (
                  <View key={p.slug} style={[styles.row, styles.body]}>
                    <View style={{ flex: COLS[0], alignItems: 'flex-start', gap: 4 }}>
                      <Text size={14} weight={800}>
                        {name(p)}
                      </Text>
                      <SelectPill
                        label={t('admin.prices.unit')}
                        value={d.unit ?? p.unit ?? 'kg'}
                        options={unitOptions}
                        onChange={(unit) => setDraft(p.slug, { unit })}
                      />
                    </View>
                    <View style={{ flex: COLS[1] }}>
                      <TextInput
                        accessibilityLabel={`${name(p)}: ${t('admin.prices.col_market')}`}
                        placeholder={t('admin.prices.col_market')}
                        placeholderTextColor={colors.muted}
                        value={d.market ?? p.market ?? ''}
                        onChangeText={(market) => setDraft(p.slug, { market })}
                        maxLength={60}
                        style={styles.input}
                      />
                    </View>
                    <Text
                      size={14}
                      weight={p.price === null ? 500 : 800}
                      muted={p.price === null}
                      style={{ flex: COLS[2] }}
                    >
                      {p.price === null ? t('admin.prices.notSet') : formatXAF(p.price, lang)}
                    </Text>
                    <Text size={13} muted style={{ flex: COLS[3] }}>
                      {p.updated_at ? stamp(p.updated_at) : '—'}
                    </Text>
                    <View style={{ flex: COLS[4] }}>
                      <TextInput
                        accessibilityLabel={`${name(p)}: ${t('admin.prices.col_new')}`}
                        placeholder="—"
                        placeholderTextColor={colors.muted}
                        keyboardType="numeric"
                        value={d.price ?? ''}
                        onChangeText={(v) => setDraft(p.slug, { price: v.replace(/[^0-9]/g, '') })}
                        maxLength={9}
                        style={styles.input}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        ) : null}
        {problem ? (
          <Text size={13} weight={700} color={colors.danger} style={styles.problem} accessibilityRole="alert">
            {t(`admin.prices.problem_${problem}`)}
          </Text>
        ) : null}
        <View style={styles.publish}>
          <Button
            label={t('admin.prices.publish')}
            variant="primary"
            disabled={changed.length === 0 || publish.isPending}
            onPress={send}
          />
        </View>

        <View style={styles.card}>
          <Text size={16} weight={800}>
            {t('admin.prices.addTitle')}
          </Text>
          <Field
            label={t('admin.prices.productName')}
            placeholder={t('admin.prices.productHint')}
            value={fresh.name}
            onChangeText={(name) => setFresh({ ...fresh, name })}
            maxLength={40}
          />
          <View style={styles.pair}>
            <SelectPill
              label={t('admin.prices.unit')}
              value={fresh.unit}
              options={unitOptions}
              onChange={(unit) => setFresh({ ...fresh, unit })}
            />
          </View>
          <Field
            label={t('admin.prices.col_market')}
            placeholder={t('admin.prices.marketHint')}
            value={fresh.market}
            onChangeText={(market) => setFresh({ ...fresh, market })}
            maxLength={60}
          />
          <Field
            label={t('admin.prices.price')}
            keyboardType="numeric"
            value={fresh.price}
            onChangeText={(v) => setFresh({ ...fresh, price: v.replace(/[^0-9]/g, '') })}
            maxLength={9}
          />
          <View style={styles.publish}>
            <Button
              label={t('admin.prices.add')}
              variant="small"
              disabled={add.isPending}
              onPress={addProduct}
            />
          </View>
        </View>
      </View>
    </AdminPage>
  );
}

const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: 860, alignSelf: 'center' },
  table: {
    marginTop: 14,
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inner: { minWidth: 820, flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18 },
  head: { paddingVertical: 14, backgroundColor: colors.softFill },
  body: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.divider },
  input: {
    height: 42,
    paddingHorizontal: 14,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.white,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
  },
  problem: { marginTop: 10 },
  publish: { marginTop: 14, alignItems: 'flex-start' },
  card: {
    marginTop: 28,
    gap: 4,
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  pair: { marginTop: 8, alignItems: 'flex-start' },
});
