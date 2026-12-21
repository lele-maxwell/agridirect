import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

import { ApiError } from '../../api/client';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useToast } from '../../components/Toast';
import { useAddCategory, useAdminCatalog, useSetCategory, useSetRegion } from '../../hooks/useAdminCatalog';
import { useLang } from '../../hooks/useFormat';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { AdminPage } from './AdminPage';

// More > Categories & regions: show or hide each kind of produce, add a new one, choose the pilot regions.
export function CatalogScreen() {
  const { t } = useTranslation();
  const lang = useLang();
  const toast = useToast();
  const catalog = useAdminCatalog(true);
  const setCategory = useSetCategory();
  const setRegion = useSetRegion();
  const add = useAddCategory();
  const [name, setName] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  const failed = (e: unknown) =>
    setProblem(e instanceof ApiError && e.code === 'keep_one' ? 'keepOne' : 'failed');
  const nameOf = (kind: 'category' | 'region', slug: string, api: string) =>
    t(`${kind}.${kind === 'region' ? slug.replace('-', '') : slug}`, { defaultValue: api });

  const submit = () => {
    const value = name.trim();
    if (value.length < 2) return setProblem('short');
    setProblem(null);
    add.mutate(
      { name_en: value },
      {
        onSuccess: () => {
          setName('');
          toast(t('admin.catalog.added'));
        },
        onError: (e) =>
          setProblem(e instanceof ApiError && e.code === 'already_exists' ? 'exists' : 'failed'),
      },
    );
  };

  return (
    <AdminPage title={t('admin.more.catalog')}>
      <View style={styles.column}>
        {catalog.isPending ? <StateNotice kind="loading" /> : null}
        {catalog.isError ? <StateNotice kind="error" onRetry={() => void catalog.refetch()} /> : null}
        {catalog.data ? (
          <>
            <View style={styles.list}>
              {catalog.data.categories.map((c, i) => (
                <View key={c.slug} style={[styles.row, i > 0 && styles.divider]}>
                  <View style={styles.name}>
                    <Text size={15} weight={700}>
                      {nameOf('category', c.slug, c.name[lang])}
                    </Text>
                    <Text size={12} muted>
                      {t('admin.catalog.listings', { count: c.used })}
                    </Text>
                  </View>
                  <Text size={13} muted>
                    {t(c.active ? 'admin.catalog.visible' : 'admin.catalog.hidden')}
                  </Text>
                  <Switch
                    accessibilityLabel={`${nameOf('category', c.slug, c.name[lang])}: ${t('admin.catalog.visible')}`}
                    value={c.active}
                    disabled={setCategory.isPending}
                    trackColor={{ true: colors.primary, false: colors.inputBorder }}
                    thumbColor={colors.white}
                    {...({ activeThumbColor: colors.white } as object)}
                    onValueChange={(active) => {
                      setProblem(null);
                      setCategory.mutate({ slug: c.slug, active }, { onError: failed });
                    }}
                  />
                </View>
              ))}
            </View>
            <View style={styles.addRow}>
              <TextInput
                accessibilityLabel={t('admin.catalog.newHint')}
                placeholder={t('admin.catalog.newHint')}
                placeholderTextColor={colors.muted}
                value={name}
                onChangeText={setName}
                maxLength={40}
                style={styles.input}
              />
              <Button
                label={t('admin.catalog.add')}
                variant="smallPrimary"
                disabled={add.isPending}
                onPress={submit}
              />
            </View>
            {problem ? (
              <Text
                size={13}
                weight={700}
                color={colors.danger}
                style={styles.problem}
                accessibilityRole="alert"
              >
                {t(`admin.catalog.problem_${problem}`)}
              </Text>
            ) : null}
            <Text size={16} weight={800} style={styles.heading}>
              {t('admin.catalog.regions')}
            </Text>
            <View style={styles.chips}>
              {catalog.data.regions.map((r) => (
                <Pressable
                  key={r.slug}
                  accessibilityRole="button"
                  accessibilityState={{ selected: r.active }}
                  disabled={setRegion.isPending}
                  onPress={() => {
                    setProblem(null);
                    setRegion.mutate({ slug: r.slug, active: !r.active }, { onError: failed });
                  }}
                  style={[styles.chip, r.active && styles.chipOn]}
                >
                  {r.active ? <Icon name="check" size={13} color={colors.white} /> : null}
                  <Text size={14} weight={700} color={r.active ? colors.white : colors.text}>
                    {nameOf('region', r.slug, r.name[lang])}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text size={12} muted style={styles.hint}>
              {t('admin.catalog.hint')}
            </Text>
          </>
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 18 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  name: { flex: 1 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  input: {
    flex: 1,
    height: 48,
    paddingHorizontal: 18,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.white,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
  },
  problem: { marginTop: 8 },
  heading: { marginTop: 24, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.white,
    cursor: 'pointer',
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  hint: { marginTop: 12, lineHeight: 18 },
});
