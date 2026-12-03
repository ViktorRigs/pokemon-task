import { Assets, Sprite, type Texture } from 'pixi.js';
import meadowUrl from '../assets/meadow.png';

export class Background extends Sprite {
  constructor() {
    super();
    this.anchor.set(0.5);
  }

  async load(): Promise<void> {
    try {
      this.texture = await Assets.load<Texture>(meadowUrl);
    } catch (error) {
      console.error(error);
    }
  }

  cover(width: number, height: number): void {
    this.position.set(width / 2, height / 2);
    this.scale.set(Math.max(width / this.texture.width, height / this.texture.height));
  }
}
