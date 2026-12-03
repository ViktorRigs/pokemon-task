import './style.css';
import { Application } from 'pixi.js';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from './config';
import { Game } from './game/Game';
import { Background } from './view/Background';

const app = new Application();
await app.init({
  width: window.innerWidth,
  height: window.innerHeight,
  background: COLORS.background,
  antialias: true,
  roundPixels: true,
  autoDensity: true,
  resolution: window.devicePixelRatio || 1,
});

document.querySelector<HTMLDivElement>('#app')!.appendChild(app.canvas);

const background = new Background();
const game = new Game();
app.stage.addChild(background, game);

function fitToScreen(): void {
  const width = window.innerWidth;
  const height = window.innerHeight;
  app.renderer.resize(width, height);
  background.cover(width, height);

  const scale = Math.min(width / GAME_WIDTH, height / GAME_HEIGHT);
  game.scale.set(scale);
  game.position.set((width - GAME_WIDTH * scale) / 2, (height - GAME_HEIGHT * scale) / 2);
}

window.addEventListener('resize', fitToScreen);
fitToScreen();

await background.load();
fitToScreen();
