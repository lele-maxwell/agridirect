import { useTranslation } from 'react-i18next';

import type { ApiProfile } from '../../../api/types';
import { Button } from '../../../components/Button';
import { Text } from '../../../components/Text';
import { SellerMedia } from '../SellerMedia';
import { stepsFor } from './draft';
import { StepBar } from './StepBar';

// The last step of registration: a photo or logo and, for a cooperative, the certificate.
// Both are optional here; the account is already sent for approval.
export function RegisterPhotos({ profile, onDone }: { profile: ApiProfile; onDone: () => void }) {
  const { t } = useTranslation();
  const total = stepsFor(profile.role === 'cooperative' ? 'cooperative' : 'farmer', true).length;
  return (
    <>
      <StepBar n={total} total={total} />
      <Text accessibilityRole="header" size={22} weight={800} style={{ marginBottom: 8 }}>
        {t('sell.wizard.photosTitle')}
      </Text>
      <Text size={14} muted style={{ marginBottom: 16, lineHeight: 20 }}>
        {t(profile.role === 'cooperative' ? 'sell.wizard.photosTextCoop' : 'sell.wizard.photosText')}
      </Text>
      <SellerMedia profile={profile} />
      <Button label={t('sell.wizard.done')} onPress={onDone} />
    </>
  );
}
