import type { ImageSourcePropType } from 'react-native';

import type { ApiPhoto } from '../../api/types';

// A category slug: the eight built in, and any the team adds.
export type CategoryKey = string;

export type SellerKind = 'farm' | 'coop';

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

// The seller as a listing card shows it (already in the reader's language).
export interface ListingSeller {
  id: string;
  name: string; // "Mbalmayo Cocoa Growers (demo)"
  shortName: string; // "Mbalmayo Cocoa Growers"
  initials: string;
  kind: SellerKind;
  type: string; // "Cooperative"
  badge: string; // "Verified by AgriDirect"
  town: string;
  regionName: string; // the region in the reader's language
  photoUrl?: string; // the shop's own photo or logo, when it has one
}

// A seller page as the screens show it.
export interface Seller extends ListingSeller {
  since: string;
  reply: string;
  about: string;
  activeListings: number;
  demo: boolean;
  photo?: ImageSourcePropType;
}

// A listing as the screens show it (already in the reader's language).
export interface Listing {
  id: string;
  title: string;
  category: CategoryKey;
  seller: ListingSeller;
  price: { amount: number; unit: string } | null;
  qty: string;
  min: string;
  until: string;
  updated: string;
  grade: string;
  pickup: string;
  desc: string;
  place: string; // "Mbalmayo, Centre"
  demo: boolean;
  image?: ImageSourcePropType; // the first photo, for cards
  photos: ApiPhoto[];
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
