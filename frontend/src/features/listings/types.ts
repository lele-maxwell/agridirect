import type { ImageSourcePropType } from 'react-native';

import type { CategoryKey, SellerKind } from './demo/types';

export type { CategoryKey, SellerKind };

export const categoryKeys: readonly CategoryKey[] = [
  'cocoa',
  'coffee',
  'grains',
  'plantain',
  'vegetables',
  'roots',
  'beans',
  'rice',
];

// A seller as the screens show it (already in the reader's language).
export interface Seller {
  id: string;
  name: string; // "Mbalmayo Cocoa Growers (demo)"
  shortName: string; // "Mbalmayo Cocoa Growers"
  initials: string;
  kind: SellerKind;
  type: string;
  badge: string;
  town: string;
  region: string; // region key, e.g. "North West"
  regionName: string; // the region in the reader's language
  since: string;
  reply: string;
  about: string;
  activeListings: number;
  photo?: ImageSourcePropType;
}

// A listing as the screens show it (already in the reader's language).
export interface Listing {
  id: number;
  title: string;
  category: CategoryKey;
  seller: Seller;
  price: { amount: number; unit: string } | null;
  qty: string;
  min: string;
  until: string;
  updated: string;
  grade: string;
  pickup: string;
  desc: string;
  place: string; // "Mbalmayo, Centre"
  image?: ImageSourcePropType;
}

export type SortKey = 'recent' | 'qty' | 'until';

export interface ListingFilters {
  query: string;
  category: CategoryKey | 'all';
  region: string | 'all';
  kind: SellerKind | 'all';
  sort: SortKey;
}

export const noFilters: ListingFilters = {
  query: '',
  category: 'all',
  region: 'all',
  kind: 'all',
  sort: 'recent',
};
