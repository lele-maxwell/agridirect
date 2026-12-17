// Shape of the demo records (see demoData.ts). The API will return the same facts.
export type CategoryKey =
  'cocoa' | 'coffee' | 'grains' | 'plantain' | 'vegetables' | 'roots' | 'beans' | 'rice';

export type SellerKind = 'farm' | 'coop';

export interface DemoSellerTexts {
  type: string;
  badge: string;
  reply: string;
  about: string;
}

export interface DemoSeller {
  id: string;
  name: string;
  initials: string;
  kind: SellerKind;
  town: string;
  region: string;
  since: string;
  en: DemoSellerTexts;
  fr: DemoSellerTexts;
}

export interface DemoListingTexts {
  title: string;
  qty: string;
  min: string;
  until: string;
  updated: string;
  grade: string;
  pickup: string;
  desc: string;
  priceUnit: string;
}

export interface DemoListing {
  id: number;
  category: CategoryKey;
  sellerId: string;
  price: { amount: number; unit: string } | null;
  quantity: number; // in kg, for sorting
  availableDays: number; // days left, for sorting
  ageDays: number; // days since the seller last updated it
  en: DemoListingTexts;
  fr: DemoListingTexts;
}
