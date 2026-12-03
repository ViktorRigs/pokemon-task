import { describe, expect, it } from 'vitest';
import { getTypeEffectiveness } from './typeChart';

describe('getTypeEffectiveness', () => {
  it.each([
    ['fire', 'grass', 2],
    ['water', 'fire', 2],
    ['fire', 'water', 0.5],
    ['electric', 'ground', 0],
    ['normal', 'ghost', 0],
    ['normal', 'normal', 1],
  ])('%s against %s is x%s', (attacker, defender, expected) => {
    expect(getTypeEffectiveness([attacker], [defender])).toBe(expected);
  });

  it('multiplies over both types of the defender', () => {
    expect(getTypeEffectiveness(['electric'], ['water', 'flying'])).toBe(4);
    expect(getTypeEffectiveness(['fire'], ['grass', 'water'])).toBe(1);
    expect(getTypeEffectiveness(['ground'], ['fire', 'flying'])).toBe(0);
  });

  it('uses the best type of the attacker', () => {
    expect(getTypeEffectiveness(['normal', 'flying'], ['ghost'])).toBe(1);
    expect(getTypeEffectiveness(['grass', 'poison'], ['grass'])).toBe(2);
  });

  it('treats unknown types as neutral', () => {
    expect(getTypeEffectiveness(['unknown'], ['fire'])).toBe(1);
    expect(getTypeEffectiveness(['fire'], ['unknown'])).toBe(1);
  });
});
