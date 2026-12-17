import type { AnyIconName } from '../Icon';

export interface NavItem {
  key: 'home' | 'produce' | 'prices' | 'sell';
  icon: AnyIconName;
  path: string;
}

// Buyer navigation, as in the prototype: Home, Produce, Prices, Sell.
export const buyerNav: NavItem[] = [
  { key: 'home', icon: 'home', path: '/' },
  { key: 'produce', icon: 'grid', path: '/produce' },
  { key: 'prices', icon: 'price', path: '/prices' },
  { key: 'sell', icon: 'sell', path: '/sell' },
];

// The top-level pages that show the bottom tabs on phones (the prototype hides them on inner pages).
export const topLevelSegments = ['produce', 'prices', 'sell'] as const;
