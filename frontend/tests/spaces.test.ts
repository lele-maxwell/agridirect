import { snapSpaces } from '../src/features/sell/bundle/spaces';

describe('snapSpaces', () => {
  it('keeps a multiple of the step', () => {
    expect(snapSpaces('5', 5, 20)).toBe(5);
    expect(snapSpaces('15', 5, 20)).toBe(15);
    expect(snapSpaces('100', 5, 20)).toBe(100);
  });
  it('rounds up to the next multiple', () => {
    expect(snapSpaces('7', 5, 20)).toBe(10);
    expect(snapSpaces('11', 5, 20)).toBe(15);
    expect(snapSpaces('1', 5, 20)).toBe(5);
  });
  it('never goes below one bundle or above the most', () => {
    expect(snapSpaces('0', 5, 20)).toBe(5);
    expect(snapSpaces('-10', 5, 20)).toBe(5);
    expect(snapSpaces('500', 5, 20)).toBe(100);
  });
  it('turns junk into one bundle', () => {
    expect(snapSpaces('', 5, 20)).toBe(5);
    expect(snapSpaces('abc', 5, 20)).toBe(5);
  });
  it('follows a different step', () => {
    expect(snapSpaces('7', 3, 10)).toBe(9);
  });
});
