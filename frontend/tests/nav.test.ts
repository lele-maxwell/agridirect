import { activeNav, initials, isSellerRole } from '../src/components/shell/nav';

describe('seller navigation', () => {
  it('knows who is a seller', () => {
    expect(isSellerRole('farmer')).toBe(true);
    expect(isSellerRole('cooperative')).toBe(true);
    expect(isSellerRole('buyer')).toBe(false);
    expect(isSellerRole(undefined)).toBe(false);
  });
  it('turns a shop name into initials', () => {
    expect(initials('Green Valley Farm')).toBe('GV');
    expect(initials('  maxwell ')).toBe('M');
    expect(initials('Éleveurs unis')).toBe('ÉU');
    expect(initials(undefined)).toBe('');
  });
  it('marks the right item on for a seller', () => {
    expect(activeNav(true, ['[lang]', 'sell'])).toBe('dashboard');
    expect(activeNav(true, ['[lang]', 'sell', '[id]'])).toBe('myProduce');
    expect(activeNav(true, ['[lang]', 'sell', 'new'])).toBe('myProduce');
    expect(activeNav(true, ['[lang]', 'sell', 'produce'])).toBe('myProduce');
    expect(activeNav(true, ['[lang]', 'sell', 'account'])).toBe('');
    expect(activeNav(true, ['[lang]', 'sell', 'requests'])).toBe('dashboard');
    expect(activeNav(true, ['[lang]', 'produce'])).toBe('market');
    expect(activeNav(true, ['[lang]', 'listing', '[id]'])).toBe('market');
    expect(activeNav(true, ['[lang]', 'alerts'])).toBe('alerts');
    expect(activeNav(true, ['[lang]', 'prices'])).toBe('');
  });
  it('keeps the buyer navigation as it was', () => {
    expect(activeNav(false, ['[lang]'])).toBe('home');
    expect(activeNav(false, ['[lang]', 'sell'])).toBe('sell');
    expect(activeNav(false, ['[lang]', 'prices'])).toBe('prices');
  });
});
