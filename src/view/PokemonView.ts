import gsap from 'gsap';
import { Container, Graphics, Sprite, Text, type PointData } from 'pixi.js';
import { COLORS, FONT_FAMILY } from '../config';
import type { Combatant } from '../game/loadCombatants';
import { formatName } from './display';
import { HpBar } from './HpBar';

const SPRITE_SCALE = 2.5;
const INFO_WIDTH = 220;
const INFO_HEIGHT = 74;
const INFO_GAP = 12;
const MIN_INFO_CLEARANCE = 100;
const FAINT_DROP = 90;

export const ATTACK_IMPACT_TIME = 0.25;

export class PokemonView extends Container {
  readonly displayName: string;
  readonly home: PointData;
  readonly hpBar: HpBar;
  readonly spriteHeight: number;
  private readonly body = new Container();
  private readonly sprite: Sprite;
  private readonly infoBox = new Container();

  constructor({ fighter, texture, bounds, mirrored }: Combatant, home: PointData) {
    super();
    this.displayName = formatName(fighter.name);
    this.home = { x: home.x, y: home.y };
    this.position.set(home.x, home.y);

    this.sprite = new Sprite(texture);
    this.sprite.anchor.set((bounds.left + bounds.right) / 2 / texture.width, bounds.bottom / texture.height);
    this.sprite.scale.set(mirrored ? -SPRITE_SCALE : SPRITE_SCALE, SPRITE_SCALE);
    this.spriteHeight = (bounds.bottom - bounds.top) * SPRITE_SCALE;

    const shadow = new Graphics()
      .ellipse(0, 0, (bounds.right - bounds.left) * SPRITE_SCALE * 0.42, 10)
      .fill({ color: 0x000000, alpha: 0.25 });
    this.body.addChild(shadow, this.sprite);

    const panel = new Graphics()
      .roundRect(-INFO_WIDTH / 2, 0, INFO_WIDTH, INFO_HEIGHT, 10)
      .fill({ color: COLORS.panel, alpha: 0.85 });

    const nameText = new Text({
      text: this.displayName,
      style: { fontFamily: FONT_FAMILY, fontSize: 18, fontWeight: 'bold', fill: COLORS.text },
    });
    nameText.position.set(-INFO_WIDTH / 2 + 20, 8);

    this.hpBar = new HpBar(fighter.maxHp);
    this.hpBar.position.set(-INFO_WIDTH / 2 + 20, 36);

    this.infoBox.addChild(panel, nameText, this.hpBar);
    this.infoBox.y = -Math.max(this.spriteHeight, MIN_INFO_CLEARANCE) - INFO_GAP - INFO_HEIGHT;

    this.addChild(this.body, this.infoBox);
  }

  enter(offsetX: number): gsap.core.Timeline {
    return gsap
      .timeline()
      .from(this, { x: this.home.x + offsetX, duration: 0.8, ease: 'power3.out' })
      .from(this.infoBox, { alpha: 0, duration: 0.4 }, '-=0.3');
  }

  attack(target: PointData): gsap.core.Timeline {
    const reachX = (target.x - this.home.x) * 0.45;
    const reachY = (target.y - this.home.y) * 0.45;

    return gsap
      .timeline()
      .to(this.body, { x: reachX, y: reachY, duration: ATTACK_IMPACT_TIME, ease: 'power2.in' })
      .to(
        this.sprite,
        { y: -40, duration: ATTACK_IMPACT_TIME / 2, yoyo: true, repeat: 1, ease: 'sine.out' },
        0,
      )
      .to(this.body, { x: 0, y: 0, duration: 0.35, ease: 'power2.out' }, ATTACK_IMPACT_TIME + 0.05);
  }

  hit(isCrit: boolean): gsap.core.Timeline {
    return gsap
      .timeline()
      .to(this.sprite, { alpha: 0.2, duration: 0.07, yoyo: true, repeat: isCrit ? 7 : 5, ease: 'none' })
      .fromTo(
        this.sprite,
        { x: -6 },
        { x: 6, duration: 0.05, yoyo: true, repeat: 5, ease: 'none', immediateRender: false },
        0,
      )
      .set(this.sprite, { x: 0, alpha: 1 });
  }

  faint(): gsap.core.Timeline {
    return gsap
      .timeline()
      .to(this.body, { y: FAINT_DROP, duration: 0.7, ease: 'power2.in' })
      .to(this, { alpha: 0, duration: 0.7, ease: 'power1.in' }, 0);
  }

  showFinalPose(fainted: boolean): void {
    this.position.set(this.home.x, this.home.y);
    this.body.position.set(0, fainted ? FAINT_DROP : 0);
    this.sprite.position.set(0, 0);
    this.sprite.alpha = 1;
    this.infoBox.alpha = 1;
    this.alpha = fainted ? 0 : 1;
  }
}
