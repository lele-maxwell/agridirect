import { changeOf } from '../src/features/prices/change';

describe('changeOf', () => {
  it('is a rounded percent against the previous price', () => {
    expect(changeOf({ price: 550, previous_price: 500 })).toBe(10);
    expect(changeOf({ price: 450, previous_price: 500 })).toBe(-10);
  });
  it('is null when there is nothing to compare', () => {
    expect(changeOf({ price: 500, previous_price: null })).toBeNull();
    expect(changeOf({ price: 500, previous_price: 500 })).toBeNull();
    expect(changeOf({ price: null, previous_price: 500 })).toBeNull();
  });
});
