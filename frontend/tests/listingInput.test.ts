import { dateIn, parseNumber, toInput, type FormValues } from '../src/features/sell/listingInput';

const values: FormValues = {
  category: 'cocoa',
  title: ' Dry cocoa ',
  description: '',
  quantity: '50',
  unit: 'bag',
  minOrder: '5',
  price: '1 400',
  days: '30',
};
const today = new Date(2027, 0, 20); // 20 January 2027

describe('listing form', () => {
  it('reads numbers the way people write them', () => {
    expect(parseNumber('1 400')).toBe(1400);
    expect(parseNumber('1,5')).toBe(1.5);
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('-3')).toBeNull();
  });

  it('counts days across month ends', () => {
    expect(dateIn(14, today)).toBe('2027-02-03');
    expect(dateIn(30, new Date(2027, 11, 20))).toBe('2028-01-19');
  });

  it('builds the API body', () => {
    expect(toInput(values, null, today)).toEqual({
      input: {
        category: 'cocoa',
        title: 'Dry cocoa',
        description: '',
        quantity: 50,
        unit: 'bag',
        min_order_qty: 5,
        price: 1400,
        available_until: '2027-02-19',
      },
    });
  });

  it('leaves the price out when empty and keeps an old date on request', () => {
    const r = toInput({ ...values, price: '', days: 'keep' }, '2027-05-01', today);
    expect(r).toMatchObject({ input: { price: null, available_until: '2027-05-01' } });
  });

  it('says what is wrong', () => {
    expect(toInput({ ...values, title: 'x' }, null)).toEqual({ problem: 'title' });
    expect(toInput({ ...values, quantity: '0' }, null)).toEqual({ problem: 'quantity' });
    expect(toInput({ ...values, minOrder: '60' }, null)).toEqual({ problem: 'minOrder' });
    expect(toInput({ ...values, price: 'free' }, null)).toEqual({ problem: 'price' });
  });
});
