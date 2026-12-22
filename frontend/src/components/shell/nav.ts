import type { AnyIconName } from '../Icon';

export interface NavItem {
  key:
    | 'home'
    | 'produce'
    | 'prices'
    | 'sell'
    | 'dashboard'
    | 'myProduce'
    | 'market'
    | 'alerts'
    | 'overview'
    | 'review'
    | 'users'
    | 'reports'
    | 'more';
  icon: AnyIconName;
  path: string;
  /** A count shown in red next to the label (what is waiting). */
  badge?: number;
}

// Buyer navigation, as in the prototype: Home, Produce, Prices, Sell.
export const buyerNav: NavItem[] = [
  { key: 'home', icon: 'home', path: '/' },
  { key: 'produce', icon: 'grid', path: '/produce' },
  { key: 'prices', icon: 'price', path: '/prices' },
  { key: 'sell', icon: 'sell', path: '/sell' },
];

// A signed-in farmer or cooperative sees this instead, as in the prototype's Farmer frames.
export const sellerNav: NavItem[] = [
  { key: 'dashboard', icon: 'dash', path: '/sell' },
  { key: 'myProduce', icon: 'list', path: '/sell/produce' },
  { key: 'market', icon: 'store', path: '/produce' },
  { key: 'alerts', icon: 'bell', path: '/alerts' },
];

// The admin's own navigation (Web · Admin in the prototype).
export const adminNav: NavItem[] = [
  { key: 'overview', icon: 'dash', path: '/admin' },
  { key: 'review', icon: 'check', path: '/admin/review' },
  { key: 'users', icon: 'users', path: '/admin/users' },
  { key: 'reports', icon: 'flag', path: '/admin/reports' },
  { key: 'more', icon: 'more', path: '/admin/more' },
];

/** Which admin item is on: the page after /admin; the extra lists belong to More. */
export function activeAdmin(segments: string[]): string {
  const page = segments[2] ?? 'overview';
  return ['stale', 'requests', 'activity', 'catalog', 'prices', 'update', 'rules', 'bundles'].includes(page)
    ? 'more'
    : page;
}

// The top-level pages that show the bottom tabs on phones (the prototype hides them on inner pages).
export const topLevelSegments = ['produce', 'prices', 'sell', 'alerts', 'admin'] as const;

export const isSellerRole = (role?: string | null) => role === 'farmer' || role === 'cooperative';

/** Which nav item is on, from the route segments (`['[lang]', 'sell', 'new']`). */
export function activeNav(seller: boolean, segments: string[]): string {
  const page = segments[1] ?? 'home';
  if (!seller) return page;
  if (page === 'sell') {
    const sub = segments[2];
    if (sub === undefined || sub === 'requests') return 'dashboard';
    return sub === 'account' ? '' : 'myProduce';
  }
  if (page === 'produce' || page === 'listing' || page === 'seller') return 'market';
  return page === 'alerts' ? 'alerts' : '';
}

/** "Green Valley Farm" becomes "GV"; one word gives one letter. */
export function initials(name?: string | null): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((w) => Array.from(w)[0]?.toUpperCase() ?? '')
    .join('');
}
