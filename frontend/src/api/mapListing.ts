// Turns what the API returns into what the screens show, in the reader's language.
// The API sends facts (12, "tonne", "2027-01-31"); words and date formats belong to the app.
import i18n, { type Lang } from '../i18n';
import type { CategoryKey, Listing, ListingSeller, Seller } from '../features/listings/types';
import type { ApiListing, ApiPhoto, ApiSeller, ApiUnit } from './types';

const t = (lang: Lang, key: string, options?: Record<string, unknown>) =>
  i18n.t(key, { lng: lang, ...options });

const number = (lang: Lang, n: number) =>
  new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: 2 }).format(n);

// "12 tonnes", "40 bags (60 kg)", "500 kg". Under one tonne reads better in kilos.
export function formatAmount(n: number, unit: ApiUnit, bagSizeKg: number | null, lang: Lang): string {
  if (unit === 'tonne' && n < 1) return t(lang, 'unit.kg', { n: number(lang, n * 1000) });
  if (unit === 'kg') return t(lang, 'unit.kg', { n: number(lang, n) });
  const key = unit === 'bag' && bagSizeKg ? 'unit.bagSized' : `unit.${unit}`;
  return t(lang, key, { count: n, n: number(lang, n), size: bagSizeKg ? number(lang, bagSizeKg) : '' });
}

// "/ kg", "/ 100 kg bag", "/ crate": the unit a price is quoted per.
export function formatPriceUnit(unit: ApiUnit, bagSizeKg: number | null, lang: Lang): string {
  return unit === 'bag' && bagSizeKg
    ? t(lang, 'priceUnit.bagSized', { size: number(lang, bagSizeKg) })
    : t(lang, `priceUnit.${unit}`);
}

// 2027-01-31 -> "31 Jan 2027" / "31 janv. 2027". Read as a calendar date, never shifted by time zone.
export function formatDate(iso: string, lang: Lang): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatAge(iso: string, lang: Lang, now: number = Date.now()): string {
  const days = Math.max(0, Math.floor((now - Date.parse(iso)) / 86_400_000));
  return days === 0 ? t(lang, 'time.today') : t(lang, 'time.daysAgo', { count: days });
}

export function formatReply(minutes: number | null, lang: Lang): string {
  if (minutes === null) return '–';
  if (minutes < 60) return t(lang, 'reply.underHour');
  if (minutes >= 1440) return t(lang, 'reply.sameDay');
  return t(lang, 'reply.hours', { count: Math.round(minutes / 60) });
}

// "Mbalmayo Cocoa Growers (demo)" -> "MC"
export const initialsOf = (name: string) =>
  name
    .replace(/\s*\(demo\)\s*$/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

function listingSeller(
  ref: { id: string; name: string; kind: 'farm' | 'coop' },
  town: string,
  regionName: string,
  lang: Lang,
): ListingSeller {
  return {
    id: ref.id,
    name: ref.name,
    shortName: ref.name.replace(/\s*\(demo\)\s*$/i, ''),
    initials: initialsOf(ref.name),
    kind: ref.kind,
    type: t(lang, `sellerKind.${ref.kind}`),
    badge: t(lang, 'verifiedBadge'),
    town,
    regionName,
  };
}

/** The photo to show where it is small on the screen. */
export const smallPhoto = (p: ApiPhoto): string => p.small ?? p.url;

export function toListing(a: ApiListing, lang: Lang): Listing {
  const regionName = a.region.name[lang];
  return {
    id: a.id,
    title: a.title[lang],
    category: a.category as CategoryKey,
    seller: listingSeller(a.seller, a.town, regionName, lang),
    price: a.price
      ? { amount: a.price.amount, unit: formatPriceUnit(a.price.unit, a.bag_size_kg, lang) }
      : null,
    qty: formatAmount(a.quantity, a.unit, a.bag_size_kg, lang),
    min: formatAmount(a.min_order_qty, a.unit, a.bag_size_kg, lang),
    until: formatDate(a.available_until, lang),
    updated: formatAge(a.updated_at, lang),
    grade: a.grade[lang],
    pickup: a.pickup[lang],
    desc: a.description[lang],
    place: `${a.town}, ${regionName}`,
    demo: a.demo,
    image: a.photos[0] ? { uri: smallPhoto(a.photos[0]) } : undefined,
    photos: a.photos,
  };
}

export function toSeller(a: ApiSeller, lang: Lang): Seller {
  const regionName = a.region?.name[lang] ?? '';
  return {
    ...listingSeller(a, a.town ?? '', regionName, lang),
    since: String(a.member_since),
    reply: formatReply(a.usual_reply_minutes, lang),
    about: a.bio[lang],
    activeListings: a.active_listings,
    demo: a.demo,
    photoUrl: a.photo ?? undefined,
  };
}
