import { eachPrice, normalPrice, packsProblem, savingOf } from '../src/features/sell/bundle/packs';

const packs = [
  { slots: 5, price: 1000 },
  { slots: 15, price: 2700 },
  { slots: 30, price: 4800 },
  { slots: 60, price: 8400 },
];

describe('bundle packs', () => {
  it('compares each pack with the smallest one', () => {
    expect(packs.map((p) => normalPrice(p, packs))).toEqual([1000, 3000, 6000, 12000]);
    expect(packs.map((p) => savingOf(p, packs))).toEqual([0, 10, 20, 30]);
    expect(packs.map(eachPrice)).toEqual([200, 180, 160, 140]);
  });
  it('never overstates a saving', () => {
    expect(savingOf({ slots: 15, price: 2690 }, packs)).toBe(10); // 10.33%
    expect(savingOf({ slots: 15, price: 3000 }, packs)).toBe(0);
    expect(eachPrice({ slots: 3, price: 1000 })).toBe(334);
  });
  it('accepts growing packs and refuses the rest', () => {
    const change = (i: number, p: Partial<(typeof packs)[0]>) =>
      packs.map((x, j) => (i === j ? { ...x, ...p } : x));
    expect(packsProblem(packs)).toBeNull();
    expect(packsProblem(change(0, { slots: 0 }))).toBe('range');
    expect(packsProblem(change(0, { price: NaN }))).toBe('range');
    expect(packsProblem(change(3, { slots: 501 }))).toBe('range');
    expect(packsProblem(change(1, { slots: 5 }))).toBe('order');
    expect(packsProblem(change(2, { price: 2600 }))).toBe('order');
    expect(packsProblem(change(1, { price: 3001 }))).toBe('order');
  });
});
