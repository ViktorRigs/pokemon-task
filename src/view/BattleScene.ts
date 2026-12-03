import gsap from 'gsap';
import { Container, Graphics, Text } from 'pixi.js';
import { LEFT, opponentOf, RIGHT, type Attack, type BattleResult, type Turn } from '../battle/logic';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH, LEFT_HOME, RIGHT_HOME } from '../config';
import type { Combatant } from '../game/loadCombatants';
import { effectivenessLabel } from './display';
import { ATTACK_IMPACT_TIME, PokemonView } from './PokemonView';

const ENTER_OFFSET = 900;
const TURN_PAUSE = 0.3;
const FLASH_MARGIN = 1500;

export class BattleScene extends Container {
  private readonly combatants: readonly [Combatant, Combatant];
  private readonly result: BattleResult;
  private readonly views: readonly [PokemonView, PokemonView];
  private readonly popups = new Container();
  private readonly flash = new Graphics();
  private readonly context = gsap.context(() => {});
  private readonly abortController = new AbortController();
  private winnerBanner: Container | null = null;
  private finished = false;

  constructor(combatants: readonly [Combatant, Combatant], result: BattleResult) {
    super();
    this.combatants = combatants;
    this.result = result;
    this.views = [
      new PokemonView(combatants[LEFT], LEFT_HOME),
      new PokemonView(combatants[RIGHT], RIGHT_HOME),
    ];

    this.flash
      .rect(-FLASH_MARGIN, -FLASH_MARGIN, GAME_WIDTH + FLASH_MARGIN * 2, GAME_HEIGHT + FLASH_MARGIN * 2)
      .fill(0xffffff);
    this.flash.alpha = 0;

    this.addChild(this.views[RIGHT], this.views[LEFT], this.popups, this.flash);
  }

  async play(): Promise<void> {
    try {
      await this.animate(() => this.enter());
      for (const turn of this.result.turns) {
        await this.animate(() => this.playTurn(turn));
      }
      await this.animate(() => this.views[opponentOf(this.result.winner)].faint());
      await this.animate(() => this.showWinner());
    } catch (error) {
      if (!this.abortController.signal.aborted) throw error;
    } finally {
      this.finished = true;
    }
  }

  skip(): void {
    if (this.finished || this.abortController.signal.aborted) return;
    this.stopAnimations();
    this.showFinalState();
  }

  override destroy(): void {
    this.stopAnimations();
    super.destroy({ children: true });
  }

  private stopAnimations(): void {
    this.abortController.abort();
    this.context.kill();
  }

  private animate(create: () => gsap.core.Animation): Promise<void> {
    const { signal } = this.abortController;
    if (signal.aborted) return Promise.reject(signal.reason);

    let animation!: gsap.core.Animation;
    this.context.add(() => {
      animation = create();
    });

    return new Promise((resolve, reject) => {
      const onAbort = () => reject(signal.reason);
      signal.addEventListener('abort', onAbort, { once: true });
      animation.then(() => {
        signal.removeEventListener('abort', onAbort);
        resolve();
      });
    });
  }

  private enter(): gsap.core.Timeline {
    return gsap
      .timeline()
      .add([this.views[LEFT].enter(-ENTER_OFFSET), this.views[RIGHT].enter(ENTER_OFFSET)])
      .add(() => {}, `+=${TURN_PAUSE}`);
  }

  private playTurn(turn: Turn): gsap.core.Timeline {
    const { attacker, defender, isCrit, hpAfter } = turn;
    const attackerView = this.views[attacker];
    const defenderView = this.views[defender];

    const impact: gsap.core.Animation[] = [
      defenderView.hit(isCrit),
      defenderView.hpBar.animateTo(hpAfter),
      this.showDamage(defenderView, turn),
    ];
    if (isCrit) impact.push(this.playCritEffect());

    return gsap
      .timeline()
      .add(attackerView.attack(defenderView.home))
      .add(impact, ATTACK_IMPACT_TIME)
      .add(() => {}, `+=${TURN_PAUSE}`);
  }

  private showDamage(target: PokemonView, { damage, isCrit, effectiveness }: Attack): gsap.core.Timeline {
    const damageText = new Text({
      text: isCrit ? `${damage}!` : `${damage}`,
      style: {
        fontFamily: FONT_FAMILY,
        fontSize: isCrit ? 44 : 32,
        fontWeight: 'bold',
        fill: isCrit ? COLORS.crit : COLORS.damage,
        stroke: { color: COLORS.background, width: 6 },
      },
    });
    damageText.anchor.set(0.5);

    const effectivenessText = new Text({
      text: effectivenessLabel(effectiveness),
      style: {
        fontFamily: FONT_FAMILY,
        fontSize: 18,
        fontWeight: 'bold',
        fill: COLORS.accent,
        stroke: { color: COLORS.background, width: 4 },
      },
    });
    effectivenessText.anchor.set(0.5);
    effectivenessText.y = 34;

    const popup = new Container();
    popup.addChild(damageText, effectivenessText);
    popup.position.set(target.home.x, target.home.y - target.spriteHeight / 2);
    popup.alpha = 0;
    this.popups.addChild(popup);

    return gsap
      .timeline({ onComplete: () => popup.destroy({ children: true }) })
      .set(popup, { alpha: 1 })
      .from(popup.scale, { x: 0.3, y: 0.3, duration: 0.25, ease: 'back.out(3)', immediateRender: false }, 0)
      .to(popup, { y: popup.y - 50, duration: 0.9, ease: 'power1.out' }, 0)
      .to(popup, { alpha: 0, duration: 0.3 }, 0.6);
  }

  private playCritEffect(): gsap.core.Timeline {
    return gsap
      .timeline()
      .to(this.flash, { alpha: 0.45, duration: 0.05 })
      .to(this.flash, { alpha: 0, duration: 0.3 })
      .fromTo(
        this,
        { x: -12, y: 6 },
        { x: 12, y: -6, duration: 0.05, yoyo: true, repeat: 7, ease: 'none', immediateRender: false },
        0,
      )
      .set(this, { x: 0, y: 0 });
  }

  private showWinner(): gsap.core.Timeline {
    const banner = this.createWinnerBanner();
    return gsap
      .timeline()
      .from(banner.scale, { x: 0, y: 0, duration: 0.5, ease: 'back.out(2)' })
      .from(banner, { alpha: 0, duration: 0.2 }, 0);
  }

  private createWinnerBanner(): Container {
    const text = new Text({
      text: `${this.views[this.result.winner].displayName} печели!`,
      style: { fontFamily: FONT_FAMILY, fontSize: 36, fontWeight: 'bold', fill: COLORS.accent },
    });
    text.anchor.set(0.5);

    const background = new Graphics()
      .roundRect(-text.width / 2 - 24, -text.height / 2 - 8, text.width + 48, text.height + 16, 14)
      .fill({ color: COLORS.panel, alpha: 0.9 });

    const banner = new Container();
    banner.addChild(background, text);
    banner.position.set(GAME_WIDTH / 2, 36);
    this.addChild(banner);
    this.winnerBanner = banner;
    return banner;
  }

  private showFinalState(): void {
    const finalHp = [this.combatants[LEFT].fighter.maxHp, this.combatants[RIGHT].fighter.maxHp];
    for (const turn of this.result.turns) finalHp[turn.defender] = turn.hpAfter;

    const loser = opponentOf(this.result.winner);
    this.views.forEach((view, side) => {
      view.showFinalPose(side === loser);
      view.hpBar.setHp(finalHp[side]);
    });

    this.position.set(0, 0);
    this.flash.alpha = 0;
    for (const child of this.popups.removeChildren()) child.destroy({ children: true });

    const banner = this.winnerBanner ?? this.createWinnerBanner();
    banner.scale.set(1);
    banner.alpha = 1;
  }
}
