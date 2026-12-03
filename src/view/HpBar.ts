import gsap from 'gsap';
import { Container, Graphics, Text } from 'pixi.js';
import { COLORS, FONT_FAMILY } from '../config';
import { hpColor } from './display';

const BAR_WIDTH = 180;
const BAR_HEIGHT = 12;
const BAR_RADIUS = 6;

export class HpBar extends Container {
  private readonly maxHp: number;
  private readonly state: { hp: number };
  private readonly bar = new Graphics();
  private readonly valueText: Text;

  constructor(maxHp: number) {
    super();
    this.maxHp = maxHp;
    this.state = { hp: maxHp };

    this.valueText = new Text({
      text: '',
      style: { fontFamily: FONT_FAMILY, fontSize: 13, fill: COLORS.muted },
    });
    this.valueText.anchor.set(1, 0);
    this.valueText.position.set(BAR_WIDTH, BAR_HEIGHT + 4);

    this.addChild(this.bar, this.valueText);
    this.redraw();
  }

  animateTo(hp: number): gsap.core.Tween {
    return gsap.to(this.state, {
      hp,
      duration: 0.6,
      ease: 'power2.out',
      onUpdate: () => this.redraw(),
    });
  }

  setHp(hp: number): void {
    this.state.hp = hp;
    this.redraw();
  }

  private redraw(): void {
    const ratio = this.state.hp / this.maxHp;
    const fillWidth = BAR_WIDTH * ratio;

    this.bar.clear().roundRect(0, 0, BAR_WIDTH, BAR_HEIGHT, BAR_RADIUS).fill(COLORS.hpTrack);
    if (fillWidth > 0) {
      this.bar
        .roundRect(0, 0, fillWidth, BAR_HEIGHT, Math.min(BAR_RADIUS, fillWidth / 2))
        .fill(hpColor(ratio));
    }

    this.valueText.text = `${Math.ceil(this.state.hp)} / ${this.maxHp}`;
  }
}
