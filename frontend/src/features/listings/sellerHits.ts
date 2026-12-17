import type { Listing, ListingSeller } from './types';

// Sellers whose name or town matches the search, taken from the listings found. Shown above the produce.
export function sellerHits(listings: Listing[], query: string): ListingSeller[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const seen = new Map<string, ListingSeller>();
  for (const { seller } of listings) {
    if (!seen.has(seller.id) && `${seller.name} ${seller.town}`.toLowerCase().includes(q)) {
      seen.set(seller.id, seller);
    }
  }
  return [...seen.values()];
}
