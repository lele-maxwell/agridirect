import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../components/Button';
import { Sheet } from '../../components/Sheet';
import { StateNotice } from '../../components/StateNotice';
import { Text } from '../../components/Text';
import { useAuth } from '../../auth/AuthProvider';
import { SIGNED_IN_NOTE_KEY, tripStore } from '../../auth/storage';
import { useToast } from '../../components/Toast';
import { useGo } from '../../hooks/useGo';
import { useMe } from '../../hooks/useMe';
import { useMyListings } from '../../hooks/useMyListings';
import { colors } from '../../theme/colors';
import { radii } from '../../theme/tokens';
import { MyProduce } from './MyProduce';
import { RegisterForm } from './RegisterForm';
import { clearPhotosPending, photosPending } from './register/draft';
import { RegisterPhotos } from './register/RegisterPhotos';
import { RegisterWizard } from './register/RegisterWizard';
import { SellerMedia } from './SellerMedia';
import { needsWelcome, Welcome } from './Welcome';

// Signed in: register (first time), wait for approval, or see the account.
export function AccountPanel() {
  const { t } = useTranslation();
  const auth = useAuth();
  const go = useGo();
  const me = useMe();
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);
  const [welcomed, setWelcomed] = useState(false);
  const [photosDone, setPhotosDone] = useState(false);
  const mine = me.data?.profile;
  const toast = useToast();
  const shop = mine?.display_name ?? mine?.full_name;
  const sellerHere = mine !== undefined && mine !== null && mine.role !== 'buyer';
  // Once per sign-in, tell the seller who they are signed in as.
  useEffect(() => {
    if (!sellerHere || !shop || tripStore.get(SIGNED_IN_NOTE_KEY) !== null) return;
    tripStore.set(SIGNED_IN_NOTE_KEY, '1');
    toast(t('sell.signedInAs', { name: shop }));
  }, [sellerHere, shop, toast, t]);
  // Only an approved seller can have listings; a waiting one has none by definition.
  const listings = useMyListings(mine?.account_status === 'active' && mine.role !== 'buyer');

  if (me.isPending) return null;
  // With a saved copy (no network), show it instead of an error.
  if (me.isError && !me.data) return <StateNotice kind="error" onRetry={() => void me.refetch()} />;

  const isAdmin = auth.user?.roles.includes('admin') ?? false;
  const profile = me.data.profile;
  // Admins are not sellers; everyone else without a profile registers first.
  if (!profile && !isAdmin) return <RegisterWizard signedIn />;
  // A buyer (made when they first contacted a seller) has no shop and no seller screens.
  const isBuyer = profile?.role === 'buyer';
  // Just registered: one more step for a photo (and a cooperative's certificate), then the account.
  if (profile && !isBuyer && !photosDone && photosPending()) {
    return (
      <RegisterPhotos
        profile={profile}
        onDone={() => {
          clearPhotosPending();
          setPhotosDone(true);
        }}
      />
    );
  }

  const status = profile?.account_status;
  const fixable = !isBuyer && (status === 'pending' || status === 'rejected');
  if (editing && profile && fixable) {
    return (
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
  }
  // A seller with no listing yet sees the first steps once per sign-in: right after registering
  // (waiting for approval) and when signing in later.
  const live = status === 'active' || status === 'pending';
  if (live && !isBuyer && !welcomed && needsWelcome()) {
    if (status === 'active' && listings.isPending) return null;
    if (status === 'pending' || listings.data?.length === 0) {
      return <Welcome approved={status === 'active'} onDone={() => setWelcomed(true)} />;
    }
  }
  return (
    <>
      <Text accessibilityRole="header" size={26} weight={800} style={styles.title}>
        {status === 'pending' && !isBuyer
          ? t('sell.pendingTitle')
          : !isBuyer && shop
            ? t('sell.hello', { name: shop })
            : t('sell.account')}
      </Text>
      {status && status !== 'active' ? (
        <Text size={14} muted style={styles.lead}>
          {t(`sell.text_${status}`)}
        </Text>
      ) : null}
      {(fixable || status === 'suspended') && !isBuyer && profile?.review_note ? (
        <View style={styles.reason}>
          <Text size={13} weight={800}>
            {t(
              status === 'rejected'
                ? 'sell.reasonRejected'
                : status === 'suspended'
                  ? 'sell.reasonSuspended'
                  : 'sell.reasonChanges',
            )}
          </Text>
          <Text size={15} style={styles.reasonText}>
            {profile.review_note}
          </Text>
        </View>
      ) : null}
      {fixable ? (
        <Button
          label={t(status === 'rejected' ? 'sell.edit.again' : 'sell.edit.open')}
          variant="secondary"
          style={styles.gapBottom}
          onPress={() => setEditing(true)}
        />
      ) : null}
      {isBuyer ? (
        <Text size={14} muted style={styles.lead}>
          {t('sell.buyerNote')}
        </Text>
      ) : null}
      {profile && !isBuyer && status !== 'suspended' ? <SellerMedia profile={profile} /> : null}
      {status === 'active' && !isBuyer ? <MyProduce /> : null}
      <View style={styles.card}>
        {profile ? (
          <>
            <Text size={13} muted>
              {t(isBuyer ? 'sell.buyerName' : 'sell.shop')}
            </Text>
            <Text size={17} weight={700}>
              {profile.full_name}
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
        <Text size={15} weight={700} style={styles.statusText}>
          {status ? t(`sell.account_${status}`) : t('sell.team')}
        </Text>
      </View>
      {isAdmin ? (
        <Button label={t('admin.open')} style={styles.gapBottom} onPress={() => go('/admin')} />
      ) : null}
      <Button label={t('sell.signOut')} variant="secondary" onPress={() => setConfirming(true)} />
      <Sheet visible={confirming} onClose={() => setConfirming(false)} title={t('sell.signOutTitle')}>
        <Text size={14} muted style={styles.lead}>
          {t('sell.signOutText')}
        </Text>
        <Button label={t('sell.signOut')} variant="danger" onPress={auth.signOut} />
        <Button
          label={t('sell.stay')}
          variant="secondary"
          style={styles.gapTop}
          onPress={() => setConfirming(false)}
        />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 6 },
  lead: { marginBottom: 18, lineHeight: 20 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    padding: 18,
    marginBottom: 18,
  },
  gap: { marginTop: 14 },
  statusText: { color: colors.primary },
  gapTop: { marginTop: 10 },
  reason: {
    backgroundColor: colors.softFill,
    borderRadius: radii.hero,
    padding: 14,
    marginBottom: 14,
  },
  reasonText: { marginTop: 6, lineHeight: 21 },
  gapBottom: { marginBottom: 10 },
});
