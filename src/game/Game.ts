import gsap from 'gsap';
import { Container, Text } from 'pixi.js';
import { LEFT, RIGHT, simulateBattle } from '../battle/logic';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { Button } from '../ui/Button';
import { ErrorPanel } from '../ui/ErrorPanel';
import { LoadingIndicator } from '../ui/LoadingIndicator';
import { BattleScene } from '../view/BattleScene';
import { loadCombatants, type Combatant } from './loadCombatants';

const CONTROLS_Y = GAME_HEIGHT - 40;
const LOAD_ERROR_MESSAGE = 'Покемоните не можаха да се заредят. Провери връзката и опитай пак.';
const BATTLE_ERROR_MESSAGE = 'Битката прекъсна заради грешка. Опитай пак.';

export class Game extends Container {
  private readonly arena = new Container();
  private readonly hint: Text;
  private readonly loader = new LoadingIndicator();
  private readonly errorPanel: ErrorPanel;
  private readonly newBattleButton: Button;
  private readonly speedButton: Button;
  private readonly skipButton: Button;
  private scene: BattleScene | null = null;
  private busy = false;
  private fastMode = false;

  constructor() {
    super();

    this.hint = new Text({
      text: 'Натисни „Нова битка“, за да започнеш',
      style: {
        fontFamily: FONT_FAMILY,
        fontSize: 24,
        fontWeight: 'bold',
        fill: COLORS.damage,
        stroke: { color: COLORS.background, width: 5 },
      },
    });
    this.hint.anchor.set(0.5);
    this.hint.position.set(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20);

    this.loader.position.set(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40);

    this.errorPanel = new ErrorPanel(() => void this.startBattle());
    this.errorPanel.position.set(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20);

    this.newBattleButton = new Button('Нова битка', () => void this.startBattle(), { width: 220 });
    this.newBattleButton.position.set(GAME_WIDTH / 2, CONTROLS_Y);

    this.speedButton = new Button('Скорост x1', () => this.toggleSpeed(), {
      width: 160,
      color: COLORS.accent,
    });
    this.speedButton.position.set(GAME_WIDTH / 2 - 220, CONTROLS_Y);

    this.skipButton = new Button('Пропусни', () => this.scene?.skip(), { width: 160, color: COLORS.accent });
    this.skipButton.position.set(GAME_WIDTH / 2 + 220, CONTROLS_Y);
    this.skipButton.setEnabled(false);

    this.addChild(
      this.arena,
      this.hint,
      this.loader,
      this.errorPanel,
      this.speedButton,
      this.newBattleButton,
      this.skipButton,
    );
  }

  async startBattle(): Promise<void> {
    if (this.busy) return;
    this.setBusy(true);
    try {
      this.clearScene();
      this.hint.visible = false;
      this.errorPanel.hide();

      const combatants = await this.fetchCombatants();
      if (combatants) await this.runBattle(combatants);
    } finally {
      this.setBusy(false);
    }
  }

  private async fetchCombatants(): Promise<[Combatant, Combatant] | null> {
    this.loader.show();
    try {
      return await loadCombatants();
    } catch (error) {
      console.error(error);
      this.errorPanel.show(LOAD_ERROR_MESSAGE);
      return null;
    } finally {
      this.loader.hide();
    }
  }

  private async runBattle(combatants: [Combatant, Combatant]): Promise<void> {
    try {
      const result = simulateBattle(combatants[LEFT].fighter, combatants[RIGHT].fighter);
      this.scene = new BattleScene(combatants, result);
      this.arena.addChild(this.scene);
      this.skipButton.setEnabled(true);
      await this.scene.play();
    } catch (error) {
      console.error(error);
      this.clearScene();
      this.errorPanel.show(BATTLE_ERROR_MESSAGE);
    } finally {
      this.skipButton.setEnabled(false);
    }
  }

  private setBusy(busy: boolean): void {
    this.busy = busy;
    this.newBattleButton.setEnabled(!busy);
  }

  private clearScene(): void {
    this.scene?.destroy();
    this.scene = null;
  }

  private toggleSpeed(): void {
    this.fastMode = !this.fastMode;
    gsap.globalTimeline.timeScale(this.fastMode ? 2 : 1);
    this.speedButton.setLabel(this.fastMode ? 'Скорост x2' : 'Скорост x1');
  }
}
