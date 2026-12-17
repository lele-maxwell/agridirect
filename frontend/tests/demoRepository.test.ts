import {
  findListing,
  findListings,
  findSeller,
  findSellerListings,
  findSellers,
} from '../src/features/listings/demoRepository';
import { noFilters } from '../src/features/listings/types';

describe('demo repository', () => {
  it('returns every listing with no filter', () => {
    expect(findListings(noFilters, 'en').length).toBeGreaterThan(0);
  });

  it('filters by category', () => {
    const rows = findListings({ ...noFilters, category: 'cocoa' }, 'en');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((l) => l.category === 'cocoa')).toBe(true);
  });

  it('searches by title, case-insensitive', () => {
    const rows = findListings({ ...noFilters, query: 'COCOA' }, 'en');
    expect(rows.length).toBeGreaterThan(0);
  });

  it('returns nothing for a search that matches nothing', () => {
    expect(findListings({ ...noFilters, query: 'zzzz-nothing' }, 'en')).toEqual([]);
  });

  it('answers in the chosen language', () => {
    const en = findListing(1, 'en');
    const fr = findListing(1, 'fr');
    expect(en?.id).toBe(fr?.id);
    expect(en?.title).not.toBe(fr?.title);
  });

  it('returns undefined for an unknown listing or seller', () => {
    expect(findListing(99999, 'en')).toBeUndefined();
    expect(findSeller('nope', 'en')).toBeUndefined();
  });

  it("lists a seller's produce and counts it", () => {
    const listing = findListing(1, 'en');
    const seller = listing!.seller;
    const own = findSellerListings(seller.id, 'en');
    expect(own.length).toBe(seller.activeListings);
    expect(own.every((l) => l.seller.id === seller.id)).toBe(true);
  });

  it('finds sellers only when there is a search text', () => {
    expect(findSellers(noFilters, 'en')).toEqual([]);
  });

  it('never exposes a phone number or email', () => {
    const text = JSON.stringify(findListings(noFilters, 'en'));
    expect(text).not.toMatch(/@|\+?\d{3}[ -]?\d{2}[ -]?\d{2}[ -]?\d{2}/);
  });
});
