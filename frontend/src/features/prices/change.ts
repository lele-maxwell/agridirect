import type { ApiPrice } from '../../api/types';

// Whole-number change since the previous price, or null when there is nothing to compare.
export function changeOf(p: Pick<ApiPrice, 'price' | 'previous_price'>): number | null {
  if (p.price === null || p.previous_price === null || p.previous_price === p.price) return null;
  return Math.round(((p.price - p.previous_price) / p.previous_price) * 100);
}
