import { useTranslation } from 'react-i18next';

import type { ApiListingStatus } from '../../api/types';
import { Text } from '../../components/Text';
import { colors } from '../../theme/colors';

const ink: Record<ApiListingStatus, string> = {
  draft: colors.muted,
  pending_review: colors.infoText,
  active: colors.primaryLightText,
  paused: colors.warning,
  sold: colors.muted,
  rejected: colors.danger,
  expired: colors.muted,
};

// Status as coloured text, never a coloured tile.
export function ListingStatus({ status }: { status: ApiListingStatus }) {
  const { t } = useTranslation();
  return (
    <Text size={14} weight={700} color={ink[status]}>
      {t(`sell.listingStatus.${status}`)}
    </Text>
  );
}
