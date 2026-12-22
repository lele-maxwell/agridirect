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
export function ListingStatus({
  status,
  needsConfirmation = false,
  noSpace = false,
}: {
  status: ApiListingStatus;
  needsConfirmation?: boolean;
  /** Paused because a bundle ended. */
  noSpace?: boolean;
}) {
  const { t } = useTranslation();
  const stale = status === 'active' && needsConfirmation;
  return (
    <Text size={14} weight={700} color={stale ? colors.warning : ink[status]}>
      {t(
        stale
          ? 'sell.listingStatus.needs_confirmation'
          : `sell.listingStatus.${noSpace ? 'no_space' : status}`,
      )}
    </Text>
  );
}
