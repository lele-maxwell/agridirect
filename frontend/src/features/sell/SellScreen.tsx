import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Page } from '../../components/Page';
import { Wrap } from '../../components/Wrap';
import { useAuth } from '../../auth/AuthProvider';
import { ComingSoon } from '../soon/ComingSoon';
import { AccountPanel } from './AccountPanel';
import { readDraft } from './register/draft';
import { RegisterWizard } from './register/RegisterWizard';
import { SignInPanel } from './SignInPanel';

// The Sell tab: sign in, register as a seller, wait for approval, then the account.
export function SellScreen() {
  const auth = useAuth();
  // Signed out and registering: the wizard (its answers survive a reload).
  const [registering, setRegistering] = useState<{ phone?: string } | null>(() => (readDraft() ? {} : null));
  if (!auth.available) return <ComingSoon />; // sign-in runs in the web app for now
  return (
    <Page>
      <Wrap style={styles.wrap}>
        {auth.status === 'loading' ? (
          <View />
        ) : auth.status === 'signedOut' ? (
          registering ? (
            <RegisterWizard
              signedIn={false}
              initialPhone={registering.phone}
              onExit={() => setRegistering(null)}
            />
          ) : (
            <SignInPanel onRegister={(phone) => setRegistering({ phone })} />
          )
        ) : (
          <AccountPanel />
        )}
      </Wrap>
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 28, paddingBottom: 32, maxWidth: 960 },
});
