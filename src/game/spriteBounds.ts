import type { Texture } from 'pixi.js';

export interface SpriteBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function findOpaqueBounds(pixels: ArrayLike<number>, width: number, height: number): SpriteBounds {
  let left = width;
  let top = height;
  let right = 0;
  let bottom = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] === 0) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + 1);
      bottom = Math.max(bottom, y + 1);
    }
  }

  return right === 0 ? { left: 0, top: 0, right: width, bottom: height } : { left, top, right, bottom };
}

export function measureSprite(texture: Texture): SpriteBounds {
  const { width, height } = texture;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) return { left: 0, top: 0, right: width, bottom: height };

  context.drawImage(texture.source.resource, 0, 0, width, height);
  return findOpaqueBounds(context.getImageData(0, 0, width, height).data, width, height);
}
