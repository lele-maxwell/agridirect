import type { ApiPack } from '../../../api/types';

// What the same number of listings costs at the smallest pack's price. Packs come smallest first.
export const normalPrice = (pack: ApiPack, packs: ApiPack[]) =>
  Math.floor((pack.slots * packs[0].price) / packs[0].slots);

// The saving in whole percent, rounded down so it is never overstated. 0 when there is none.
export const savingOf = (pack: ApiPack, packs: ApiPack[]) => {
  const normal = normalPrice(pack, packs);
  return normal > pack.price ? Math.floor(((normal - pack.price) * 100) / normal) : 0;
};

// The price of one listing in a pack, whole francs, rounded up.
export const eachPrice = (pack: ApiPack) => Math.ceil(pack.price / pack.slots);

export type PacksProblem = 'range' | 'order';

export const PACK_SLOTS = [1, 500] as const;
export const PACK_PRICE = [100, 1000000] as const;

// The admin's packs, checked the way the server checks them: each number in range, and every pack bigger
// and dearer than the one before but never dearer per listing.
export function packsProblem(packs: ApiPack[]): PacksProblem | null {
  const within = (n: number, [min, max]: readonly [number, number]) =>
    Number.isInteger(n) && n >= min && n <= max;
  if (!packs.every((p) => within(p.slots, PACK_SLOTS) && within(p.price, PACK_PRICE))) return 'range';
  const grows = packs.every((big, i) => {
    if (i === 0) return true;
    const small = packs[i - 1];
    return (
      big.slots > small.slots && big.price > small.price && big.price * small.slots <= small.price * big.slots
    );
  });
  return grows ? null : 'order';
}
