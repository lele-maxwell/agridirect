import type { ApiPrice } from '../../api/types';

// Change since the previous price in percent, to one decimal (3.2 means +3.2%), or null when there is
// nothing to compare.
export function changeOf(p: Pick<ApiPrice, 'price' | 'previous_price'>): number | null {
  if (p.price === null || p.previous_price === null || p.previous_price === p.price) return null;
  return Math.round(((p.price - p.previous_price) / p.previous_price) * 1000) / 10;
}
