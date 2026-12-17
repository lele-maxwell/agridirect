import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '../../components/Icon';
import { SelectPill, type SelectOption } from '../../components/SelectPill';
import { Text } from '../../components/Text';
import { useToast } from '../../components/Toast';
import { useLang } from '../../hooks/useFormat';
import { colors } from '../../theme/colors';
import { fontFamilies, radii } from '../../theme/tokens';
import {
  categoryKeys,
  noFilters,
  type ListingFilters,
  type SellerKind,
  type SortKey,
} from '../listings/types';

// The regions the prototype offers in the filter.
const regions = ['Centre', 'West', 'Adamawa', 'South West', 'North West', 'East', 'North'];
const regionKey = (r: string) => `region.${r.replace(/ /g, '').toLowerCase()}`;

interface Props {
  filters: ListingFilters;
  onChange: (next: ListingFilters) => void;
}

export function hasFilters(f: ListingFilters): boolean {
  return (
    f.category !== 'all' || f.region !== 'all' || f.kind !== 'all' || f.sort !== 'recent' || f.query !== ''
  );
}

// Search box with the camera button, then the round filter pills.
export function ProduceFilters({ filters, onChange }: Props) {
  const { t } = useTranslation();
  const toast = useToast();
  useLang(); // re-render when the language changes
  const set = (patch: Partial<ListingFilters>) => onChange({ ...filters, ...patch });

  const categories: SelectOption<string>[] = [
    { value: 'all', label: t('produce.allProduce') },
    ...categoryKeys.map((k) => ({ value: k, label: t(`category.${k}`) })),
  ];
  const regionOptions: SelectOption<string>[] = [
    { value: 'all', label: t('produce.allRegions') },
    ...regions.map((r) => ({ value: r, label: t(regionKey(r)) })),
  ];
  const kinds: SelectOption<string>[] = [
    { value: 'all', label: t('produce.allSellers') },
    { value: 'farm', label: t('produce.farmers') },
    { value: 'coop', label: t('produce.coops') },
  ];
  const sorts: SelectOption<string>[] = [
    { value: 'recent', label: t('produce.sortRecent') },
    { value: 'qty', label: t('produce.sortQty') },
    { value: 'until', label: t('produce.sortUntil') },
  ];

  return (
    <View>
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <Icon name="search" size={18} color={colors.primary} />
          <TextInput
            accessibilityLabel={t('produce.searchLabel')}
            value={filters.query}
            onChangeText={(query) => set({ query })}
            placeholder={t('produce.search')}
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.searchPhoto')}
          onPress={() => toast(t('soon.text'))}
          style={styles.camera}
        >
          <Icon name="camera" size={18} color={colors.white} />
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.bar}
        style={styles.barScroll}
      >
        <View style={styles.filterLabel}>
          <Icon name="filter" size={16} color={colors.primary} />
          <Text size={13} weight={700} color={colors.primary}>
            {t('produce.filter')}
          </Text>
        </View>
        <SelectPill
          label={t('produce.produceLabel')}
          value={filters.category}
          options={categories}
          onChange={(v) => set({ category: v as ListingFilters['category'] })}
        />
        <SelectPill
          label={t('produce.regionLabel')}
          value={filters.region}
          options={regionOptions}
          onChange={(region) => set({ region })}
        />
        <SelectPill
          label={t('produce.sellerLabel')}
          value={filters.kind}
          options={kinds}
          onChange={(v) => set({ kind: v as SellerKind | 'all' })}
        />
        <SelectPill
          label={t('produce.sortLabel')}
          value={filters.sort}
          options={sorts}
          onChange={(v) => set({ sort: v as SortKey })}
        />
        {hasFilters({ ...filters, query: '' }) ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => onChange({ ...noFilters, query: filters.query })}
            style={styles.clear}
          >
            <Text size={13} weight={700} color={colors.primary} style={styles.underline}>
              {t('produce.clearAll')}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: radii.pill,
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    color: colors.text,
    fontFamily: fontFamilies[400],
    outlineStyle: 'none',
  } as object,
  camera: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  barScroll: { marginTop: 12, flexGrow: 0 },
  bar: { gap: 8, alignItems: 'center', paddingBottom: 2 },
  filterLabel: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 4, flexShrink: 0 },
  clear: { height: 40, paddingHorizontal: 14, justifyContent: 'center', flexShrink: 0 },
  underline: { textDecorationLine: 'underline' },
});
