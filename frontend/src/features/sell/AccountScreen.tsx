import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Page } from '../../components/Page';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { Wrap } from '../../components/Wrap';
import { useAuth } from '../../auth/AuthProvider';
import { useGo } from '../../hooks/useGo';
import { useMe } from '../../hooks/useMe';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { RegisterForm } from './RegisterForm';
import { ShopForm } from './ShopForm';
import { SellerMedia } from './SellerMedia';
import { SellScreen } from './SellScreen';
import { SignOut } from './SignOut';

// My account, behind the avatar: photo or logo, the details, edit while being checked, Log out.
export function AccountScreen() {
  const { t } = useTranslation();
  const auth = useAuth();
  const go = useGo();
  const me = useMe();
  const [editing, setEditing] = useState(false);
  const [shopEditing, setShopEditing] = useState(false);
  if (auth.status !== 'signedIn') return <SellScreen />; // signed out: the sign-in page
  const profile = me.data?.profile;
  const isAdmin = auth.user?.roles.includes('admin') ?? false;
  const status = profile?.account_status;
  const approved =
    profile !== undefined && profile !== null && profile.role !== 'buyer' && status === 'active';
  const fixable =
    profile !== undefined &&
    profile !== null &&
    profile.role !== 'buyer' &&
    (status === 'pending' || status === 'rejected');

  let body;
  if (me.isPending) body = <StateNotice kind="loading" />;
  else if (me.isError && !me.data) body = <StateNotice kind="error" onRetry={() => void me.refetch()} />;
  else if (shopEditing && profile && approved) {
    body = <ShopForm profile={profile} onDone={() => setShopEditing(false)} />;
  } else if (editing && profile && fixable) {
    body = (
      <RegisterForm
        initial={{
          kind: profile.role === 'cooperative' ? 'cooperative' : 'farmer',
          full_name: profile.full_name,
          display_name: profile.display_name ?? '',
          region: profile.region ?? 'west',
          town: profile.town ?? '',
          cooperative: profile.cooperative ?? undefined,
        }}
        onCancel={() => setEditing(false)}
        onSaved={() => setEditing(false)}
      />
    );
  } else {
    body = (
      <>
        {profile && profile.role !== 'buyer' && status !== 'suspended' ? (
          <SellerMedia profile={profile} />
        ) : null}
        <View style={styles.card}>
          {profile ? (
            <>
              <Text size={13} muted>
                {t(profile.role === 'buyer' ? 'sell.buyerName' : 'sell.shop')}
              </Text>
              <Text size={17} weight={700}>
                {profile.display_name ?? profile.full_name}
              </Text>
            </>
          ) : null}
          <Text size={13} muted style={profile ? styles.gap : undefined}>
            {t('sell.phone')}
          </Text>
          <Text size={17} weight={700}>
            {auth.user?.phone}
          </Text>
          <Text size={13} muted style={styles.gap}>
            {t('sell.status')}
          </Text>
          <Text size={15} weight={700} style={styles.status}>
            {status ? t(`sell.account_${status}`) : t('sell.team')}
          </Text>
        </View>
        {approved ? (
          <Button
            label={t('sell.shop.change')}
            variant="secondary"
            style={styles.gapBottom}
            onPress={() => setShopEditing(true)}
          />
        ) : null}
        {fixable ? (
          <Button
            label={t(status === 'rejected' ? 'sell.edit.again' : 'sell.edit.open')}
            variant="secondary"
            style={styles.gapBottom}
            onPress={() => setEditing(true)}
          />
        ) : null}
        {isAdmin ? (
          <Button label={t('admin.open')} style={styles.gapBottom} onPress={() => go('/admin')} />
        ) : null}
        <SignOut />
      </>
    );
  }
  return (
    <Page>
      <Wrap style={styles.wrap}>
        <Text accessibilityRole="header" size={28} weight={800} tracking={-0.02} style={styles.title}>
          {t('sell.account')}
        </Text>
        {body}
      </Wrap>
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 28, paddingBottom: 40, maxWidth: 640 },
  title: { marginBottom: 14 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    padding: 18,
    marginBottom: 18,
  },
  gap: { marginTop: 14 },
  gapBottom: { marginBottom: 10 },
  status: { color: colors.primary },
});
