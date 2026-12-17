import en from '../src/i18n/en.json';
import fr from '../src/i18n/fr.json';
import { formatXAF } from '../src/i18n/format';

describe('translations', () => {
  it('has the same keys in English and French', () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  });

  it('has no empty text', () => {
    for (const [key, value] of [...Object.entries(en), ...Object.entries(fr)]) {
      expect(`${key}: ${value}`).not.toMatch(/: $/);
    }
  });
});

describe('formatXAF', () => {
  it('groups thousands for each language', () => {
    expect(formatXAF(1400, 'en')).toBe('1,400 XAF');
    expect(formatXAF(18000, 'fr').replace(/\s/g, ' ')).toBe('18 000 XAF');
  });
});
