import { Assets, type Texture } from 'pixi.js';
import { fetchPokemon } from '../api/pokeapi';
import {
  LEFT,
  MAX_POKEMON_ID,
  MIN_POKEMON_ID,
  pickTwoDistinctIds,
  RIGHT,
  toFighter,
  type Fighter,
  type Rng,
  type Side,
} from '../battle/logic';
import { measureSprite, type SpriteBounds } from './spriteBounds';

const SPRITE_TIMEOUT_MS = 10_000;

export interface Combatant {
  fighter: Fighter;
  texture: Texture;
  bounds: SpriteBounds;
  mirrored: boolean;
}

function rejectAfter(ms: number): Promise<never> {
  const signal = AbortSignal.timeout(ms);
  return new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });
}

async function loadCombatant(id: number, side: Side): Promise<Combatant> {
  const data = await fetchPokemon(id);
  const fighter = toFighter(data);
  const { front_default: front, back_default: back } = data.sprites;
  const useBack = side === LEFT && back !== null;
  const url = useBack ? back : front;
  if (!url) throw new Error(`No sprite available for ${data.name}`);

  const texture = await Promise.race([Assets.load<Texture>(url), rejectAfter(SPRITE_TIMEOUT_MS)]);
  texture.source.scaleMode = 'nearest';
  return { fighter, texture, bounds: measureSprite(texture), mirrored: side === LEFT && !useBack };
}

export function loadCombatants(rng: Rng = Math.random): Promise<[Combatant, Combatant]> {
  const [leftId, rightId] = pickTwoDistinctIds(MIN_POKEMON_ID, MAX_POKEMON_ID, rng);
  return Promise.all([loadCombatant(leftId, LEFT), loadCombatant(rightId, RIGHT)]);
}
