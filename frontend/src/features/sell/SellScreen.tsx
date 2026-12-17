import { StyleSheet, View } from 'react-native';

import { Page } from '../../components/Page';
import { Wrap } from '../../components/Wrap';
import { useAuth } from '../../auth/AuthProvider';
import { ComingSoon } from '../soon/ComingSoon';
import { AccountPanel } from './AccountPanel';
import { SignInPanel } from './SignInPanel';

// The Sell tab: sign in, register as a seller, wait for approval, then the account.
export function SellScreen() {
  const auth = useAuth();
  if (!auth.available) return <ComingSoon />; // sign-in runs in the web app for now
  return (
    <Page>
      <Wrap style={styles.wrap}>
        {auth.status === 'loading' ? (
          <View />
        ) : auth.status === 'signedOut' ? (
          <SignInPanel />
        ) : (
          <AccountPanel />
        )}
      </Wrap>
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 28, paddingBottom: 32, maxWidth: 480 },
});
