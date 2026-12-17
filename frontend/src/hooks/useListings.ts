// Screens get listings and sellers only through these hooks, never from the data source itself.
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { Lang } from '../i18n';
import {
  findListing,
  findListings,
  findSeller,
  findSellerListings,
  findSellers,
} from '../features/listings/demoRepository';
import type { Listing, ListingFilters, Seller } from '../features/listings/types';

function useLang(): Lang {
  const { i18n } = useTranslation();
  return i18n.language === 'fr' ? 'fr' : 'en';
}

export function useListings(filters: ListingFilters): Listing[] {
  const lang = useLang();
  const { query, category, region, kind, sort } = filters;
  return useMemo(
    () => findListings({ query, category, region, kind, sort }, lang),
    [query, category, region, kind, sort, lang],
  );
}

export function useSellerHits(filters: ListingFilters): Seller[] {
  const lang = useLang();
  const { query, category, region, kind, sort } = filters;
  return useMemo(
    () => findSellers({ query, category, region, kind, sort }, lang),
    [query, category, region, kind, sort, lang],
  );
}

export function useListing(id: number): Listing | undefined {
  const lang = useLang();
  return useMemo(() => findListing(id, lang), [id, lang]);
}

export function useSeller(id: string): Seller | undefined {
  const lang = useLang();
  return useMemo(() => findSeller(id, lang), [id, lang]);
}

export function useSellerListings(id: string): Listing[] {
  const lang = useLang();
  return useMemo(() => findSellerListings(id, lang), [id, lang]);
}
