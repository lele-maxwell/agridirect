// Stands in for the HTTP API until "Seed demo data" is done: same questions, answered from the
// demo records. Only hooks call this file; the API client replaces it without touching screens.
import i18n, { type Lang } from '../../i18n';
import { demoListings, demoSellers } from './demo/demoData';
import type { DemoListing, DemoSeller } from './demo/types';
import type { Listing, ListingFilters, Seller } from './types';

export const regionKey = (region: string) => `region.${region.replace(/ /g, '').toLowerCase()}`;

function toSeller(s: DemoSeller, lang: Lang): Seller {
  const t = s[lang];
  return {
    id: s.id,
    name: s.name,
    shortName: s.name.replace(' (demo)', ''),
    initials: s.initials,
    kind: s.kind,
    type: t.type,
    badge: t.badge,
    town: s.town,
    region: s.region,
    regionName: i18n.t(regionKey(s.region), { lng: lang }),
    since: s.since,
    reply: t.reply,
    about: t.about,
    activeListings: demoListings.filter((l) => l.sellerId === s.id).length,
  };
}

function toListing(l: DemoListing, lang: Lang): Listing {
  const t = l[lang];
  const sellerRecord = demoSellers.find((s) => s.id === l.sellerId) as DemoSeller;
  const seller = toSeller(sellerRecord, lang);
  return {
    id: l.id,
    title: t.title,
    category: l.category,
    seller,
    price: l.price ? { amount: l.price.amount, unit: t.priceUnit } : null,
    qty: t.qty,
    min: t.min,
    until: t.until,
    updated: t.updated,
    grade: t.grade,
    pickup: t.pickup,
    desc: t.desc,
    place: `${seller.town}, ${seller.regionName}`,
  };
}

export function findListings(filters: ListingFilters, lang: Lang): Listing[] {
  const q = filters.query.trim().toLowerCase();
  const rows = demoListings.filter((l) => {
    const seller = demoSellers.find((s) => s.id === l.sellerId) as DemoSeller;
    const t = l[lang];
    if (filters.category !== 'all' && l.category !== filters.category) return false;
    if (filters.region !== 'all' && seller.region !== filters.region) return false;
    if (filters.kind !== 'all' && seller.kind !== filters.kind) return false;
    if (!q) return true;
    return `${t.title} ${l.category} ${seller.town} ${seller.name}`.toLowerCase().includes(q);
  });
  rows.sort((a, b) =>
    filters.sort === 'qty'
      ? b.quantity - a.quantity
      : filters.sort === 'until'
        ? b.availableDays - a.availableDays
        : a.ageDays - b.ageDays,
  );
  return rows.map((l) => toListing(l, lang));
}

export function findListing(id: number, lang: Lang): Listing | undefined {
  const row = demoListings.find((l) => l.id === id);
  return row ? toListing(row, lang) : undefined;
}

export function findSeller(id: string, lang: Lang): Seller | undefined {
  const row = demoSellers.find((s) => s.id === id);
  return row ? toSeller(row, lang) : undefined;
}

export function findSellers(filters: ListingFilters, lang: Lang): Seller[] {
  const q = filters.query.trim().toLowerCase();
  if (!q) return [];
  return demoSellers
    .filter((s) => filters.kind === 'all' || s.kind === filters.kind)
    .filter((s) => `${s.name} ${s.town}`.toLowerCase().includes(q))
    .map((s) => toSeller(s, lang));
}

export function findSellerListings(sellerId: string, lang: Lang): Listing[] {
  return demoListings.filter((l) => l.sellerId === sellerId).map((l) => toListing(l, lang));
}
