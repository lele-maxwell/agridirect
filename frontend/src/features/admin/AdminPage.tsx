import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Page } from '../../components/Page';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useAuth } from '../../auth/AuthProvider';
import { colors } from '../../theme/colors';
import { useBreakpoint } from '../../theme/useBreakpoint';
import { ComingSoon } from '../soon/ComingSoon';

// The frame every admin page shares: only admins get in, the API checks the role again on every call.
export function AdminGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const auth = useAuth();
  if (!auth.available) return <ComingSoon />;
  if (auth.status === 'loading')
    return (
      <Page>
        <View />
      </Page>
    );
  if (auth.status !== 'signedIn' || !auth.user?.roles.includes('admin')) {
    return (
      <Page>
        <Wrap style={styles.wrap}>
          <Text size={15} weight={700}>
            {t('admin.forbidden')}
          </Text>
        </Wrap>
      </Page>
    );
  }
  return <>{children}</>;
}

export function AdminPage({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <AdminGate>
      <Page>
        <Wrap style={styles.wrap}>
          <Text accessibilityRole="header" size={28} weight={800} tracking={-0.02}>
            {title}
          </Text>
          {lead ? (
            <Text size={14} muted style={styles.lead}>
              {lead}
            </Text>
          ) : null}
          <View style={styles.body}>{children}</View>
        </Wrap>
      </Page>
    </AdminGate>
  );
}

// Cards side by side on a wide screen, one under the other on a phone.
export function AdminGrid({ children }: { children: ReactNode[] | ReactNode }) {
  const { isWide } = useBreakpoint();
  const items = (Array.isArray(children) ? children : [children]).flat().filter(Boolean);
  return (
    <View style={styles.grid}>
      {items.map((c, i) => (
        <View key={i} style={[styles.cell, isWide ? styles.half : null]}>
          {c}
        </View>
      ))}
    </View>
  );
}

export const adminStyles = StyleSheet.create({
  empty: {
    textAlign: 'center',
    padding: 22,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    borderRadius: 18,
    backgroundColor: colors.white,
  },
  error: { color: colors.danger, marginBottom: 12 },
  chips: { marginBottom: 14 },
});

const styles = StyleSheet.create({
  wrap: { paddingTop: 28, paddingBottom: 40 },
  lead: { marginTop: 4 },
  body: { marginTop: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 },
  cell: { flexGrow: 1, flexBasis: 440, maxWidth: '100%' },
  half: { maxWidth: 'calc(50% - 8px)' as '50%' }, // a card alone in its row keeps its size
});
