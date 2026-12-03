import { describe, expect, it } from 'vitest';
import { findOpaqueBounds } from './spriteBounds';

const makePixels = (rows: string[]) =>
  rows.flatMap((row) => [...row].flatMap((cell) => [0, 0, 0, cell === '#' ? 255 : 0]));

describe('findOpaqueBounds', () => {
  it('ignores the transparent padding', () => {
    expect(findOpaqueBounds(makePixels(['.....', '..#..', '.##..', '.....']), 5, 4)).toEqual({
      left: 1,
      top: 1,
      right: 3,
      bottom: 3,
    });
  });

  it('returns the full size when nothing is transparent', () => {
    expect(findOpaqueBounds(makePixels(['##', '##']), 2, 2)).toEqual({
      left: 0,
      top: 0,
      right: 2,
      bottom: 2,
    });
  });

  it('falls back to the full size when everything is transparent', () => {
    expect(findOpaqueBounds(makePixels(['..', '..']), 2, 2)).toEqual({
      left: 0,
      top: 0,
      right: 2,
      bottom: 2,
    });
  });
});
