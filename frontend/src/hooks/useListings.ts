// Screens get listings and sellers only through these hooks, never from fetch directly.
// The API answers in both languages, so a language change re-maps what is cached: no new request.
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getJson, isNotFound } from '../api/client';
import { toListing, toSeller } from '../api/mapListing';
import type { ApiListing, ApiSeller } from '../api/types';
import type { Listing, ListingFilters, Seller } from '../features/listings/types';
import { useLang } from './useFormat';

export interface Loaded<T> {
  data: T | undefined;
  isPending: boolean;
  isError: boolean;
  /** The server says it is not there (or not public): a different message from "could not load". */
  notFound: boolean;
  refetch: () => void;
}

// Slug the API uses for a region: "North West" -> "north-west".
const regionSlug = (region: string) => region.toLowerCase().replace(/ /g, '-');

function listingsPath(filters: ListingFilters, limit?: number): string {
  const p = new URLSearchParams();
  if (filters.category !== 'all') p.set('category', filters.category);
  if (filters.region !== 'all') p.set('region', regionSlug(filters.region));
  if (filters.kind !== 'all') p.set('kind', filters.kind);
  if (filters.query.trim()) p.set('q', filters.query.trim());
  if (filters.sort !== 'recent') p.set('sort', filters.sort);
  if (limit) p.set('limit', String(limit));
  const qs = p.toString();
  return `/listings${qs ? `?${qs}` : ''}`;
}

function useApi<A, R>(key: unknown[], path: string, map: (a: A, lang: 'en' | 'fr') => R): Loaded<R> {
  const lang = useLang();
  const q = useQuery({ queryKey: key, queryFn: () => getJson<A>(path) });
  const data = useMemo(() => (q.data === undefined ? undefined : map(q.data, lang)), [q.data, lang, map]);
  return {
    data,
    isPending: q.isPending,
    isError: q.isError,
    notFound: isNotFound(q.error),
    refetch: () => void q.refetch(),
  };
}

const mapListings = (rows: ApiListing[], lang: 'en' | 'fr') => rows.map((r) => toListing(r, lang));

export function useListings(filters: ListingFilters, limit?: number): Loaded<Listing[]> {
  const path = listingsPath(filters, limit);
  return useApi<ApiListing[], Listing[]>(['listings', path], path, mapListings);
}

export function useListing(id: string): Loaded<Listing> {
  return useApi<ApiListing, Listing>(['listing', id], `/listings/${encodeURIComponent(id)}`, toListing);
}

export function useSeller(id: string): Loaded<Seller> {
  return useApi<ApiSeller, Seller>(['seller', id], `/sellers/${encodeURIComponent(id)}`, toSeller);
}

export function useSellerListings(id: string): Loaded<Listing[]> {
  return useApi<ApiListing[], Listing[]>(
    ['seller-listings', id],
    `/sellers/${encodeURIComponent(id)}/listings`,
    mapListings,
  );
}
