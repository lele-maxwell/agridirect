import { normalizePhone } from '../src/auth/phone';

describe('normalizePhone', () => {
  it('adds +237 to a local Cameroon number', () => {
    expect(normalizePhone('677 00 00 00')).toBe('+237677000000');
    expect(normalizePhone('6 77-00.00.00')).toBe('+237677000000');
    expect(normalizePhone('222 00 00 00')).toBe('+237222000000');
  });
  it('keeps a full international number', () => {
    expect(normalizePhone('+237 677 000 000')).toBe('+237677000000');
    expect(normalizePhone('237677000000')).toBe('+237677000000');
    expect(normalizePhone('00237677000000')).toBe('+237677000000');
    expect(normalizePhone('+33 6 12 34 56 78')).toBe('+33612345678');
  });
  it('refuses what cannot be a number', () => {
    expect(normalizePhone('')).toBeNull();
    expect(normalizePhone('abc')).toBeNull();
    expect(normalizePhone('12345')).toBeNull();
    expect(normalizePhone('+0123456789')).toBeNull();
    expect(normalizePhone('77000000')).toBeNull();
  });
});
