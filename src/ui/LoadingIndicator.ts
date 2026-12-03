import gsap from 'gsap';
import { Container, Graphics, Text } from 'pixi.js';
import { COLORS, FONT_FAMILY } from '../config';

const RADIUS = 24;

export class LoadingIndicator extends Container {
  private readonly spinner = new Graphics();
  private spin: gsap.core.Tween | null = null;

  constructor() {
    super();

    this.spinner
      .moveTo(RADIUS, 0)
      .arc(0, 0, RADIUS, 0, Math.PI * 1.5)
      .stroke({ width: 6, color: COLORS.accent, cap: 'round' });

    const text = new Text({
      text: 'Зареждане...',
      style: { fontFamily: FONT_FAMILY, fontSize: 18, fill: COLORS.text },
    });
    text.anchor.set(0.5, 0);
    text.y = RADIUS + 16;

    const panel = new Graphics().roundRect(-90, -50, 180, 130, 16).fill({ color: COLORS.panel, alpha: 0.85 });

    this.addChild(panel, this.spinner, text);
    this.visible = false;
  }

  show(): void {
    this.visible = true;
    this.spin ??= gsap.to(this.spinner, { rotation: Math.PI * 2, duration: 0.9, repeat: -1, ease: 'none' });
  }

  hide(): void {
    this.visible = false;
    this.spin?.kill();
    this.spin = null;
    this.spinner.rotation = 0;
  }
}
