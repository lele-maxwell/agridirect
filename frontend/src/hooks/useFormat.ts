import { useTranslation } from 'react-i18next';

import { formatXAF } from '../i18n/format';
import type { Lang } from '../i18n';
import type { Listing } from '../features/listings/types';

export function useLang(): Lang {
  const { i18n } = useTranslation();
  return i18n.language === 'fr' ? 'fr' : 'en';
}

// "1,400 XAF" and "/ kg" for a listing, or null when the seller did not set a price.
export function usePrice(listing: Listing): { amount: string; unit: string } | null {
  const lang = useLang();
  if (!listing.price) return null;
  return { amount: formatXAF(listing.price.amount, lang), unit: `/ ${listing.price.unit}` };
}
