import type { PointData } from 'pixi.js';

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

export const LEFT_HOME: PointData = { x: 230, y: 436 };
export const RIGHT_HOME: PointData = { x: 760, y: 320 };

export const FONT_FAMILY = 'Trebuchet MS, Verdana, sans-serif';

export const COLORS = {
  background: 0x11111b,
  panel: 0x181825,
  text: 0xcdd6f4,
  muted: 0xa6adc8,
  accent: 0xf9e2af,
  button: 0x89b4fa,
  buttonText: 0x11111b,
  hpHigh: 0xa6e3a1,
  hpMid: 0xf9e2af,
  hpLow: 0xf38ba8,
  hpTrack: 0x45475a,
  damage: 0xffffff,
  crit: 0xfab387,
  error: 0xf38ba8,
} as const;
