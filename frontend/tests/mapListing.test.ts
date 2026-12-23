import '../src/i18n';
import {
  formatAge,
  formatAmount,
  formatDate,
  formatPriceUnit,
  formatReply,
  initialsOf,
  toListing,
  toSeller,
} from '../src/api/mapListing';
import type { ApiListing, ApiSeller } from '../src/api/types';
import { sellerHits } from '../src/features/listings/sellerHits';

const api: ApiListing = {
  id: '00000000-0000-4000-8000-0000000000e3',
  category: 'grains',
  title: { en: 'Yellow maize, dry', fr: 'Maïs jaune, sec' },
  description: { en: 'Shelled maize.', fr: 'Maïs égrené.' },
  grade: { en: 'Moisture < 13%', fr: 'Humidité < 13 %' },
  pickup: { en: 'Warehouse in Ngaoundéré.', fr: 'Entrepôt à Ngaoundéré.' },
  quantity: 25,
  unit: 'tonne',
  min_order_qty: 1,
  bag_size_kg: 100,
  price: { amount: 18000, unit: 'bag', currency: 'XAF' },
  region: { slug: 'adamawa', name: { en: 'Adamawa', fr: 'Adamaoua' } },
  town: 'Ngaoundéré',
  available_until: '2027-03-01',
  updated_at: '2026-12-17T14:04:24Z',
  demo: true,
  seller: { id: 's3', name: 'Vina Grain Farmers Group (demo)', kind: 'coop' },
  photos: [],
};

describe('amounts', () => {
  it('writes tonnes, bags and kilos in each language', () => {
    expect(formatAmount(12, 'tonne', null, 'en')).toBe('12 tonnes');
    expect(formatAmount(1, 'tonne', null, 'en')).toBe('1 tonne');
    expect(formatAmount(40, 'bag', 60, 'en')).toBe('40 bags (60 kg)');
    expect(formatAmount(40, 'bag', 60, 'fr')).toBe('40 sacs (60 kg)');
    expect(formatAmount(150, 'crate', null, 'fr')).toBe('150 cageots');
    expect(formatAmount(300, 'bunch', null, 'en')).toBe('300 bunches');
  });

  it('shows less than a tonne in kilos', () => {
    expect(formatAmount(0.5, 'tonne', null, 'en')).toBe('500 kg');
  });

  it('names the unit a price is quoted per', () => {
    expect(formatPriceUnit('kg', null, 'en')).toBe('kg');
    expect(formatPriceUnit('bag', 100, 'en')).toBe('100 kg bag');
    expect(formatPriceUnit('bag', 100, 'fr')).toBe('sac de 100 kg');
    expect(formatPriceUnit('crate', null, 'fr')).toBe('cageot');
  });
});

describe('dates', () => {
  it('formats a calendar date the same in any time zone', () => {
    expect(formatDate('2027-01-31', 'en')).toBe('31 Jan 2027');
    expect(formatDate('2027-02-28', 'fr')).toMatch(/^28 févr\.? 2027$/);
  });

  it('says how long ago something changed', () => {
    const now = Date.parse('2026-12-19T12:00:00Z');
    expect(formatAge('2026-12-19T09:00:00Z', 'en', now)).toBe('Today');
    expect(formatAge('2026-12-18T09:00:00Z', 'en', now)).toBe('1 day ago');
    expect(formatAge('2026-12-16T09:00:00Z', 'fr', now)).toBe('il y a 3 jours');
    expect(formatAge('2026-12-19T09:00:00Z', 'fr', now)).toBe("Aujourd'hui");
  });

  it('says how fast a seller usually replies', () => {
    expect(formatReply(30, 'en')).toBe('< 1 hr');
    expect(formatReply(120, 'en')).toBe('2 hrs');
    expect(formatReply(1440, 'fr')).toBe('Le jour même');
    expect(formatReply(null, 'en')).toBe('–');
  });
});

describe('toListing', () => {
  it("picks the reader's language and builds the card facts", () => {
    const fr = toListing(api, 'fr');
    expect(fr.title).toBe('Maïs jaune, sec');
    expect(fr.qty).toBe('25 tonnes');
    expect(fr.min).toBe('1 tonne');
    expect(fr.price).toEqual({ amount: 18000, unit: 'sac de 100 kg' });
    expect(fr.place).toBe('Ngaoundéré, Adamaoua');
    expect(fr.seller.type).toBe('Coopérative');
    expect(fr.seller.shortName).toBe('Vina Grain Farmers Group');
    expect(fr.demo).toBe(true);
    expect(toListing(api, 'en').title).toBe('Yellow maize, dry');
  });

  it('keeps "no price" as null', () => {
    expect(toListing({ ...api, price: null }, 'en').price).toBeNull();
  });
});

describe('toSeller', () => {
  const seller: ApiSeller = {
    id: 's1',
    name: 'Mbalmayo Cocoa Growers (demo)',
    kind: 'coop',
    bio: { en: 'About.', fr: 'À propos.' },
    town: 'Mbalmayo',
    region: { slug: 'centre', name: { en: 'Centre', fr: 'Centre' } },
    member_since: 2026,
    usual_reply_minutes: 30,
    active_listings: 3,
    demo: true,
  };

  it('builds the seller page facts', () => {
    const s = toSeller(seller, 'en');
    expect(s).toMatchObject({
      initials: 'MC',
      since: '2026',
      reply: '< 1 hr',
      about: 'About.',
      activeListings: 3,
      regionName: 'Centre',
      type: 'Cooperative',
    });
  });

  it('copes with a seller that has no place yet', () => {
    expect(toSeller({ ...seller, town: null, region: null }, 'en').regionName).toBe('');
  });
});

describe('initialsOf', () => {
  it('takes two letters and ignores "(demo)"', () => {
    expect(initialsOf('Green Valley Farm (demo)')).toBe('GV');
    expect(initialsOf('Kumba')).toBe('K');
  });
});

describe('sellerHits', () => {
  const rows = [toListing(api, 'en'), toListing({ ...api, id: 'b' }, 'en')];

  it('finds a seller by name or town, once', () => {
    expect(sellerHits(rows, 'vina')).toHaveLength(1);
    expect(sellerHits(rows, 'NGAOUNDÉRÉ')).toHaveLength(1);
  });

  it('shows nothing without a search or a match', () => {
    expect(sellerHits(rows, '')).toEqual([]);
    expect(sellerHits(rows, 'zzz')).toEqual([]);
  });
});

describe('photos', () => {
  it('uses the first photo, or none', () => {
    expect(toListing(api, 'en').image).toBeUndefined();
    const photos = [
      { id: 'p1', url: 'http://x/a.jpg' },
      { id: 'p2', url: 'http://x/b.jpg' },
    ];
    expect(toListing({ ...api, photos }, 'en').image).toEqual({ uri: 'http://x/a.jpg' });
    const withSmall = [{ ...photos[0], small: 'http://x/a_s.jpg' }];
    expect(toListing({ ...api, photos: withSmall }, 'en').image).toEqual({ uri: 'http://x/a_s.jpg' });
  });
});
