import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiListingInput, ApiMyListing } from '../../api/types';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { SelectPill, type SelectOption } from '../../components/SelectPill';
import { Text } from '../../components/Text';
import { colors } from '../../theme/colors';
import { useCatalog } from '../../hooks/useCatalog';
import { toInput, type FormProblem, type FormValues } from './listingInput';

const units = ['kg', 'tonne', 'bag', 'crate', 'bunch'];
const durations = ['14', '30', '60', '90'];

interface Props {
  initial?: ApiMyListing;
  busy: boolean;
  failed: boolean;
  /** The seller has used every free listing space. */
  full?: boolean;
  /** A live or paused listing: one Save button, and a note about what goes back to the team. */
  live?: boolean;
  onSave: (input: ApiListingInput, send: boolean) => void;
}

// One screen with few boxes: what, how much, minimum, until when, price (optional).
export function ListingForm({ initial, busy, failed, full, live, onSave }: Props) {
  const { t } = useTranslation();
  const catalog = useCatalog();
  const [v, setV] = useState<FormValues>({
    category: initial?.category ?? 'vegetables',
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    quantity: initial ? String(initial.quantity) : '',
    unit: initial?.unit ?? 'crate',
    minOrder: initial ? String(initial.min_order_qty) : '',
    price: initial?.price != null ? String(initial.price) : '',
    days: initial ? 'keep' : '30',
  });
  const [problem, setProblem] = useState<FormProblem | null>(null);
  const set = (key: keyof FormValues) => (value: string) => setV((old) => ({ ...old, [key]: value }));

  const submit = (send: boolean) => {
    const r = toInput(v, initial?.available_until ?? null);
    if ('problem' in r) return setProblem(r.problem);
    setProblem(null);
    onSave(r.input, send);
  };

  const pick = (items: string[], key: (s: string) => string): SelectOption<string>[] =>
    items.map((s) => ({ value: s, label: t(key(s)) }));
  // A listing in a category that was switched off keeps its own category in the list.
  const categoryOptions: SelectOption<string>[] = catalog.categories.map((c) => ({
    value: c.slug,
    label: c.label,
  }));
  if (initial && !categoryOptions.some((c) => c.value === initial.category)) {
    categoryOptions.push({ value: initial.category, label: catalog.categoryLabel(initial.category) });
  }
  const lengths: SelectOption<string>[] = [
    ...(initial ? [{ value: 'keep', label: initial.available_until }] : []),
    ...durations.map((d) => ({ value: d, label: t('sell.listing.days', { count: Number(d) }) })),
  ];

  return (
    <>
      <Field
        label={t('sell.listing.title')}
        placeholder={t('sell.listing.titleExample')}
        value={v.title}
        onChangeText={set('title')}
        maxLength={80}
      />
      <Picker label={t('sell.listing.category')}>
        <SelectPill
          label={t('sell.listing.category')}
          value={v.category}
          options={categoryOptions}
          onChange={set('category')}
        />
      </Picker>
      <Field
        label={t('sell.listing.quantity')}
        keyboardType="numeric"
        value={v.quantity}
        onChangeText={set('quantity')}
        maxLength={12}
      />
      <Picker label={t('sell.listing.unit')}>
        <SelectPill
          label={t('sell.listing.unit')}
          value={v.unit}
          options={pick(units, (u) => `sell.unitName.${u}`)}
          onChange={set('unit')}
        />
      </Picker>
      <Field
        label={t('sell.listing.minOrder')}
        hint={t('sell.listing.minOrderHint')}
        keyboardType="numeric"
        value={v.minOrder}
        onChangeText={set('minOrder')}
        maxLength={12}
      />
      <Picker label={t('sell.listing.until')}>
        <SelectPill label={t('sell.listing.until')} value={v.days} options={lengths} onChange={set('days')} />
      </Picker>
      <Field
        label={t('sell.listing.price')}
        hint={t('sell.listing.priceHint')}
        keyboardType="numeric"
        value={v.price}
        onChangeText={set('price')}
        maxLength={12}
      />
      <Field
        label={t('sell.listing.description')}
        placeholder={t('sell.listing.descriptionExample')}
        multiline
        value={v.description}
        onChangeText={set('description')}
        maxLength={600}
      />
      {problem ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t(`sell.listing.problem_${problem}`)}
        </Text>
      ) : null}
      {failed ? (
        <Text size={13} weight={700} style={styles.error} accessibilityRole="alert">
          {t(full ? 'sell.quota.full' : 'sell.listing.failed')}
        </Text>
      ) : null}
      {live ? (
        <>
          <Text size={13} muted style={styles.liveNote}>
            {t('sell.edit.liveNote')}
          </Text>
          <Button label={t('sell.edit.save')} disabled={busy} onPress={() => submit(false)} />
        </>
      ) : (
        <>
          <Button label={t('sell.listing.send')} disabled={busy} onPress={() => submit(true)} />
          <Button
            label={t('sell.listing.saveDraft')}
            variant="secondary"
            disabled={busy}
            style={styles.second}
            onPress={() => submit(false)}
          />
        </>
      )}
    </>
  );
}

function Picker({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.picker}>
      <Text size={13} weight={700} style={styles.pickerLabel}>
        {label}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  liveNote: { marginBottom: 12, lineHeight: 19 },
  picker: { marginBottom: 16, alignItems: 'flex-start' },
  pickerLabel: { marginBottom: 6 },
  error: { color: colors.danger, marginBottom: 12 },
  second: { marginTop: 10 },
});
