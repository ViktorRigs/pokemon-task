import { Container, Graphics, Text } from 'pixi.js';
import { COLORS, FONT_FAMILY } from '../config';
import { Button } from './Button';

const PANEL_WIDTH = 440;
const PANEL_HEIGHT = 200;

export class ErrorPanel extends Container {
  private readonly message: Text;

  constructor(onRetry: () => void) {
    super();

    const background = new Graphics()
      .roundRect(-PANEL_WIDTH / 2, -PANEL_HEIGHT / 2, PANEL_WIDTH, PANEL_HEIGHT, 16)
      .fill({ color: COLORS.panel, alpha: 0.95 })
      .stroke({ width: 2, color: COLORS.error });

    const title = new Text({
      text: 'Нещо се обърка',
      style: { fontFamily: FONT_FAMILY, fontSize: 24, fontWeight: 'bold', fill: COLORS.error },
    });
    title.anchor.set(0.5);
    title.y = -60;

    this.message = new Text({
      text: '',
      style: {
        fontFamily: FONT_FAMILY,
        fontSize: 16,
        fill: COLORS.text,
        align: 'center',
        wordWrap: true,
        wordWrapWidth: PANEL_WIDTH - 60,
      },
    });
    this.message.anchor.set(0.5);
    this.message.y = -12;

    const retryButton = new Button('Опитай пак', onRetry);
    retryButton.y = 52;

    this.addChild(background, title, this.message, retryButton);
    this.visible = false;
  }

  show(message: string): void {
    this.message.text = message;
    this.visible = true;
  }

  hide(): void {
    this.visible = false;
  }
}
