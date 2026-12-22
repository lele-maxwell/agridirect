import { changeOf } from '../src/features/prices/change';

describe('changeOf', () => {
  it('is a percent to one decimal against the previous price', () => {
    expect(changeOf({ price: 550, previous_price: 500 })).toBe(10);
    expect(changeOf({ price: 450, previous_price: 500 })).toBe(-10);
  });
  it('keeps one decimal', () => {
    expect(changeOf({ price: 1032, previous_price: 1000 })).toBe(3.2);
    expect(changeOf({ price: 986, previous_price: 1000 })).toBe(-1.4);
  });
  it('is null when there is nothing to compare', () => {
    expect(changeOf({ price: 500, previous_price: null })).toBeNull();
    expect(changeOf({ price: 500, previous_price: 500 })).toBeNull();
    expect(changeOf({ price: null, previous_price: 500 })).toBeNull();
  });
});
