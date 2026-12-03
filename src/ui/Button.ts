import { Container, Graphics, Text } from 'pixi.js';
import { COLORS, FONT_FAMILY } from '../config';

interface ButtonOptions {
  width?: number;
  height?: number;
  color?: number;
}

const HOVER_TINT = 0xdddddd;

export class Button extends Container {
  private readonly background = new Graphics();
  private readonly labelText: Text;
  private enabled = true;

  constructor(
    label: string,
    onPress: () => void,
    { width = 200, height = 48, color = COLORS.button }: ButtonOptions = {},
  ) {
    super();

    this.background.roundRect(-width / 2, -height / 2, width, height, 12).fill(color);

    this.labelText = new Text({
      text: label,
      style: { fontFamily: FONT_FAMILY, fontSize: 18, fontWeight: 'bold', fill: COLORS.buttonText },
    });
    this.labelText.anchor.set(0.5);

    this.addChild(this.background, this.labelText);

    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointertap', () => {
      if (this.enabled) onPress();
    });
    this.on('pointerover', () => {
      this.background.tint = HOVER_TINT;
    });
    this.on('pointerout', () => {
      this.background.tint = 0xffffff;
    });
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.eventMode = enabled ? 'static' : 'none';
    this.alpha = enabled ? 1 : 0.4;
    this.background.tint = 0xffffff;
  }

  setLabel(label: string): void {
    this.labelText.text = label;
  }
}
