import { describe, expect, it } from 'vitest';
import { COLORS } from '../config';
import { effectivenessLabel, formatName, hpColor } from './display';

describe('formatName', () => {
  it.each([
    ['pikachu', 'Pikachu'],
    ['some-name', 'Some Name'],
    ['farfetchd', "Farfetch'd"],
    ['mr-mime', 'Mr. Mime'],
    ['nidoran-f', 'Nidoran♀'],
    ['nidoran-m', 'Nidoran♂'],
  ])('formats %s as %s', (name, expected) => {
    expect(formatName(name)).toBe(expected);
  });
});

describe('hpColor', () => {
  it.each([
    [1, COLORS.hpHigh],
    [0.51, COLORS.hpHigh],
    [0.5, COLORS.hpMid],
    [0.21, COLORS.hpMid],
    [0.2, COLORS.hpLow],
    [0, COLORS.hpLow],
  ])('returns the right color at %s', (ratio, expected) => {
    expect(hpColor(ratio)).toBe(expected);
  });
});

describe('effectivenessLabel', () => {
  it.each([
    [4, 'Супер ефективно!'],
    [2, 'Супер ефективно!'],
    [1, ''],
    [0.5, 'Слаб ефект'],
    [0.25, 'Слаб ефект'],
    [0, 'Почти без ефект'],
  ])('describes x%s', (effectiveness, expected) => {
    expect(effectivenessLabel(effectiveness)).toBe(expected);
  });
});
