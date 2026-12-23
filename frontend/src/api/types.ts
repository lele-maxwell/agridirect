// What the public API returns (see docs/features/demo-data-and-public-api.md). Texts come in
// both languages; the app picks one when it maps them for the screens.
export interface ApiText {
  en: string;
  fr: string;
}

export type ApiUnit = 'kg' | 'tonne' | 'bag' | 'crate' | 'bunch';

export interface ApiRegion {
  slug: string;
  name: ApiText;
}

export interface ApiPhoto {
  id: string;
  url: string;
  /** The copy for lists. Missing in answers saved by an older version of the app. */
  small?: string;
}

export interface ApiListing {
  id: string;
  category: string;
  title: ApiText;
  description: ApiText;
  grade: ApiText;
  pickup: ApiText;
  quantity: number;
  unit: ApiUnit;
  min_order_qty: number;
  bag_size_kg: number | null;
  price: { amount: number; unit: ApiUnit; currency: string } | null;
  region: ApiRegion;
  town: string;
  available_until: string; // 2027-01-31
  updated_at: string; // 2026-12-17T14:04:24Z
  demo: boolean;
  seller: { id: string; name: string; kind: 'farm' | 'coop' };
  photos: ApiPhoto[];
}

export interface ApiSeller {
  id: string;
  name: string;
  kind: 'farm' | 'coop';
  bio: ApiText;
  town: string | null;
  region: ApiRegion | null;
  member_since: number;
  usual_reply_minutes: number | null;
  active_listings: number;
  demo: boolean;
  photo?: string | null;
}

export interface ApiCooperative {
  contact_role: 'president' | 'secretary' | 'manager' | 'treasurer';
  org_type: 'scoops' | 'coop_ca' | 'gic' | 'union';
  registration_number: string;
  year_registered: number;
  members: number;
  head_office: string;
}

export interface ApiProfile {
  role: 'farmer' | 'cooperative' | 'buyer' | 'admin';
  full_name: string;
  town: string | null;
  region: string | null;
  language: 'en' | 'fr';
  account_status: 'pending' | 'active' | 'rejected' | 'suspended';
  display_name: string | null;
  review_note: string | null;
  cooperative?: ApiCooperative | null;
  photo_url?: string | null;
  has_certificate?: boolean;
}

export interface ApiMe {
  id: string;
  phone: string;
  roles: string[];
  profile: ApiProfile | null;
}

export interface ApiRegistration {
  kind: 'farmer' | 'cooperative';
  full_name: string;
  display_name: string;
  region: string;
  town: string;
  language: 'en' | 'fr';
  cooperative?: ApiCooperative;
}

export interface ApiSellerReview {
  id: string;
  kind: 'farmer' | 'cooperative';
  full_name: string;
  display_name: string;
  phone: string;
  region: string | null;
  town: string | null;
  account_status: ApiProfile['account_status'];
  review_note: string | null;
  created_at: string;
  cooperative?: ApiCooperative | null;
  has_certificate?: boolean;
}

export interface ApiCatalogItem {
  slug: string;
  name: { en: string; fr: string };
}

export interface ApiCatalog {
  categories: ApiCatalogItem[];
  regions: ApiCatalogItem[];
}

export interface ApiOverview {
  farmers: number;
  cooperatives: number;
  buyers: number;
  live_listings: number;
  sellers_to_review: number;
  listings_to_review: number;
  open_reports: number;
  stale_listings: number;
}

export interface ApiStaleListing {
  id: string;
  title: string;
  seller_id: string;
  seller_name: string;
  available_until: string;
  days_since_confirmed: number;
  reminded_days_ago: number | null;
}

export interface ApiReport {
  listing_id: string;
  title: string;
  listing_status: ApiListingStatus;
  seller_id: string;
  seller_name: string;
  seller_status: ApiProfile['account_status'];
  count: number;
  reasons: string[];
  reporters: string[];
  status: 'open' | 'dismissed' | 'listing_hidden' | 'seller_suspended';
  last_at: string;
}

export type ApiListingStatus =
  'draft' | 'pending_review' | 'active' | 'paused' | 'sold' | 'rejected' | 'expired';

export interface ApiListingInput {
  category: string;
  title: string;
  description: string;
  quantity: number;
  unit: string;
  min_order_qty: number;
  price: number | null;
  available_until: string; // YYYY-MM-DD
}

export interface ApiMyListing extends ApiListingInput {
  id: string;
  status: ApiListingStatus;
  /** Paused by us because a bundle ended, not by the seller. */
  paused_for_space: boolean;
  /** A live listing not confirmed for a while: ask the seller "still available?". */
  needs_confirmation: boolean;
  /** The team asked the seller to confirm this listing. */
  team_reminded: boolean;
  updated_at: string;
  views: number;
  contact_taps: number;
  photos: ApiPhoto[];
}

export interface ApiAlert {
  kind:
    | 'request'
    | 'rejected'
    | 'confirm'
    | 'team_reminder'
    | 'update'
    | 'bundle_active'
    | 'bundle_soon'
    | 'bundle_paused';
  detail: string;
  who: string;
  title: string | null;
  at: string;
  /** When a running bundle ends. */
  until: string | null;
  /** Active: listings it adds. Soon: live listings that will be paused. Paused: listings paused now. */
  count: number | null;
}

export interface ApiAlerts {
  seen_at: string | null;
  items: ApiAlert[];
}

export interface ApiListingReview {
  id: string;
  title: string;
  description: string;
  seller_name: string;
  category: string;
  quantity: number;
  unit: string;
  min_order_qty: number;
  price: number | null;
  town: string;
  available_until: string;
  status: ApiListingStatus;
  created_at: string;
  photos: ApiPhoto[];
}

/** The answer to a logged contact request: the one place a seller's number is sent. */
export interface ApiContactReply {
  id: string;
  channel: 'call' | 'whatsapp';
  seller_name: string;
  seller_phone: string;
  buyer_name: string;
}

/** Free listing spaces of a seller (GET /api/v1/me/quota). */
export interface ApiQuota {
  limit: number;
  used: number;
  left: number;
  /** When the last running bundle ends, if the seller has one. */
  bundle_until: string | null;
}

/** One bundle pack: the listings it adds and its price in whole XAF. */
export interface ApiPack {
  slots: number;
  price: number;
}

/** What a bundle gives and costs now (GET /api/v1/bundles/offer). */
export interface ApiBundleOffer {
  /** Smallest first. */
  packs: ApiPack[];
  days: number;
  currency: 'XAF';
  /** False while payments are not set up on the server. */
  available: boolean;
}

export type ApiPurchaseStatus = 'pending' | 'processing' | 'paid' | 'failed' | 'expired';

/** One bundle purchase of the seller (POST and GET /api/v1/bundles/purchases). */
export interface ApiBundlePurchase {
  id: string;
  status: ApiPurchaseStatus;
  slots: number;
  days: number;
  amount: number;
  created_at: string;
  ends_at: string | null;
}

export interface ApiAdminPurchase {
  id: string;
  seller_name: string;
  phone_last3: string | null;
  channel: 'cm.mtn' | 'cm.orange';
  amount: number;
  status: ApiPurchaseStatus;
  created_at: string;
  paid_at: string | null;
  ends_at: string | null;
}

export interface ApiAdminBundles {
  confirmed_total: number;
  active: number;
  purchases: ApiAdminPurchase[];
}

export interface ApiAdminUser {
  id: string;
  role: 'farmer' | 'cooperative' | 'buyer';
  full_name: string;
  display_name: string | null;
  phone: string;
  town: string | null;
  account_status: ApiProfile['account_status'];
  created_at: string;
  /** Listings for a seller, requests sent for a buyer. */
  activity: number;
}

export interface ApiActivity {
  id: string;
  actor_phone: string;
  action: string;
  entity_type: 'seller' | 'buyer' | 'listing';
  entity_id: string;
  entity_name: string | null;
  detail: string | null;
  created_at: string;
}

/** One line of a seller's request log. The buyer's phone is never in it. */
export interface ApiAdminRequest {
  id: string;
  channel: 'call' | 'whatsapp';
  buyer_name: string;
  buyer_phone: string;
  seller_name: string;
  listing_title: string | null;
  created_at: string;
}

export interface ApiSellerRequest {
  id: string;
  channel: 'call' | 'whatsapp';
  buyer_name: string;
  listing_title: string | null;
  created_at: string;
}

export interface ApiPrice {
  slug: string;
  name: { en: string; fr: string };
  price: number | null;
  unit: string | null;
  market: string | null;
  /** The price before the last change. */
  previous_price: number | null;
  updated_at: string | null;
  source: string | null;
  /** The lowest price of the last 30 days. */
  lowest: number | null;
  /** The last published prices, oldest first. */
  trend: number[];
}
