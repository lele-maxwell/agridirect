import { momoPhone } from '../src/features/sell/bundle/momoPhone';

describe('momoPhone', () => {
  it('accepts a Cameroon Mobile Money number in the usual ways', () => {
    expect(momoPhone('670000000')).toBe('+237670000000');
    expect(momoPhone('6 70 00 00 00')).toBe('+237670000000');
    expect(momoPhone('+237 690 000 000')).toBe('+237690000000');
    expect(momoPhone('237690000000')).toBe('+237690000000');
  });
  it('refuses a landline, a foreign number or junk', () => {
    expect(momoPhone('222000000')).toBeNull();
    expect(momoPhone('+33612345678')).toBeNull();
    expect(momoPhone('67000')).toBeNull();
    expect(momoPhone('')).toBeNull();
    expect(momoPhone('abc')).toBeNull();
  });
});
