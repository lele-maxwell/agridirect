import { emptyCoop, toCooperative } from '../src/features/sell/CoopFields';

const filled = {
  ...emptyCoop(),
  registration_number: ' SCOOPS-0123 ',
  year_registered: '2015',
  members: '120',
  head_office: ' Rue 1.20, Foumbot ',
};

describe('toCooperative', () => {
  it('trims and turns the numbers into numbers', () => {
    expect(toCooperative(filled, 2026)).toMatchObject({
      registration_number: 'SCOOPS-0123',
      year_registered: 2015,
      members: 120,
      head_office: 'Rue 1.20, Foumbot',
    });
  });

  it('refuses what is missing or out of range', () => {
    for (const bad of [
      { registration_number: 'x' },
      { head_office: 'ab' },
      { year_registered: '1899' },
      { year_registered: '2027' },
      { year_registered: '' },
      { members: '0' },
      { members: '100001' },
    ]) {
      expect(toCooperative({ ...filled, ...bad }, 2026)).toBeNull();
    }
  });

  it('starts from the saved papers when editing', () => {
    const saved = toCooperative(filled, 2026)!;
    expect(emptyCoop(saved).year_registered).toBe('2015');
    expect(emptyCoop(saved).members).toBe('120');
  });
});
