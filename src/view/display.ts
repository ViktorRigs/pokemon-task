import { COLORS } from '../config';

const SPECIAL_NAMES: Record<string, string> = {
  farfetchd: "Farfetch'd",
  'mr-mime': 'Mr. Mime',
  'nidoran-f': 'Nidoran♀',
  'nidoran-m': 'Nidoran♂',
};

export function formatName(name: string): string {
  return (
    SPECIAL_NAMES[name] ??
    name
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ')
  );
}

export function hpColor(ratio: number): number {
  if (ratio > 0.5) return COLORS.hpHigh;
  if (ratio > 0.2) return COLORS.hpMid;
  return COLORS.hpLow;
}

export function effectivenessLabel(effectiveness: number): string {
  if (effectiveness === 0) return 'Почти без ефект';
  if (effectiveness < 1) return 'Слаб ефект';
  if (effectiveness > 1) return 'Супер ефективно!';
  return '';
}
