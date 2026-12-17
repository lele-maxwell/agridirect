import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { ApiCooperative } from '../../api/types';
import { Field } from '../../components/Field';
import { SelectPill, type SelectOption } from '../../components/SelectPill';
import { Text } from '../../components/Text';

export const ROLES = ['president', 'secretary', 'manager', 'treasurer'] as const;
export const ORG_TYPES = ['scoops', 'coop_ca', 'gic', 'union'] as const;

// What the form holds while it is being filled in (numbers stay text until sending).
export interface CoopDraft {
  contact_role: ApiCooperative['contact_role'];
  org_type: ApiCooperative['org_type'];
  registration_number: string;
  year_registered: string;
  members: string;
  head_office: string;
}

export const emptyCoop = (from?: ApiCooperative | null): CoopDraft => ({
  contact_role: from?.contact_role ?? 'president',
  org_type: from?.org_type ?? 'scoops',
  registration_number: from?.registration_number ?? '',
  year_registered: from ? String(from.year_registered) : '',
  members: from ? String(from.members) : '',
  head_office: from?.head_office ?? '',
});

/** The papers as the API wants them, or null when something is missing or out of range. */
export function toCooperative(d: CoopDraft, thisYear = new Date().getFullYear()): ApiCooperative | null {
  const year = Number(d.year_registered);
  const members = Number(d.members);
  const ok =
    d.registration_number.trim().length >= 2 &&
    d.head_office.trim().length >= 3 &&
    Number.isInteger(year) &&
    year >= 1900 &&
    year <= thisYear &&
    Number.isInteger(members) &&
    members >= 1 &&
    members <= 100000;
  if (!ok) return null;
  return {
    contact_role: d.contact_role,
    org_type: d.org_type,
    registration_number: d.registration_number.trim(),
    year_registered: year,
    members,
    head_office: d.head_office.trim(),
  };
}

// The extra questions for a cooperative: type, papers, size and office.
export function CoopFields({ value, onChange }: { value: CoopDraft; onChange: (v: CoopDraft) => void }) {
  const { t } = useTranslation();
  const set = (patch: Partial<CoopDraft>) => onChange({ ...value, ...patch });
  const roles: SelectOption<string>[] = ROLES.map((r) => ({ value: r, label: t(`sell.coop.role_${r}`) }));
  const types: SelectOption<string>[] = ORG_TYPES.map((o) => ({ value: o, label: t(`sell.coop.type_${o}`) }));
  return (
    <View>
      <Text size={15} weight={800} style={styles.heading}>
        {t('sell.coop.title')}
      </Text>
      <View style={styles.pick}>
        <Text size={13} weight={700} style={styles.label}>
          {t('sell.coop.role')}
        </Text>
        <SelectPill
          label={t('sell.coop.role')}
          value={value.contact_role}
          options={roles}
          onChange={(v) => set({ contact_role: v as CoopDraft['contact_role'] })}
        />
      </View>
      <View style={styles.pick}>
        <Text size={13} weight={700} style={styles.label}>
          {t('sell.coop.type')}
        </Text>
        <SelectPill
          label={t('sell.coop.type')}
          value={value.org_type}
          options={types}
          onChange={(v) => set({ org_type: v as CoopDraft['org_type'] })}
        />
      </View>
      <Field
        label={t('sell.coop.number')}
        hint={t('sell.coop.numberHint')}
        value={value.registration_number}
        onChangeText={(v) => set({ registration_number: v })}
        maxLength={40}
      />
      <Field
        label={t('sell.coop.year')}
        value={value.year_registered}
        onChangeText={(v) => set({ year_registered: v.replace(/\D/g, '') })}
        keyboardType="number-pad"
        maxLength={4}
      />
      <Field
        label={t('sell.coop.members')}
        value={value.members}
        onChangeText={(v) => set({ members: v.replace(/\D/g, '') })}
        keyboardType="number-pad"
        maxLength={6}
      />
      <Field
        label={t('sell.coop.office')}
        hint={t('sell.coop.officeHint')}
        value={value.head_office}
        onChangeText={(v) => set({ head_office: v })}
        maxLength={120}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { marginTop: 6, marginBottom: 10 },
  pick: { marginBottom: 16, alignItems: 'flex-start' },
  label: { marginBottom: 6 },
});
