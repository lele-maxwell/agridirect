import { MAX_SIDE, SMALL_SIDE, targetSize } from '../src/features/sell/photoUpload';

describe('photo size', () => {
  it('leaves small photos alone', () => {
    expect(targetSize(800, 600)).toEqual({});
    expect(targetSize(MAX_SIDE, 900)).toEqual({});
  });

  it('shrinks the longer side to 1280 and keeps the shape', () => {
    expect(targetSize(4000, 3000)).toEqual({ width: MAX_SIDE });
    expect(targetSize(3000, 4000)).toEqual({ height: MAX_SIDE });
    expect(targetSize(3000, 3000)).toEqual({ width: MAX_SIDE });
  });

  it('makes the small copy at most 480', () => {
    expect(targetSize(1280, 960, SMALL_SIDE)).toEqual({ width: SMALL_SIDE });
    expect(targetSize(400, 300, SMALL_SIDE)).toEqual({});
  });
});
