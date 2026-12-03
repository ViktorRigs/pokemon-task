import { getTypeEffectiveness } from './typeChart';

export type Rng = () => number;
export type Side = 0 | 1;

export interface PokemonData {
  id: number;
  name: string;
  stats: { base_stat: number; stat: { name: string } }[];
  types: { type: { name: string } }[];
}

export interface Fighter {
  readonly id: number;
  readonly name: string;
  readonly maxHp: number;
  readonly attack: number;
  readonly defense: number;
  readonly speed: number;
  readonly types: readonly string[];
}

export interface Attack {
  damage: number;
  isCrit: boolean;
  effectiveness: number;
}

export interface Turn extends Attack {
  attacker: Side;
  defender: Side;
  hpAfter: number;
}

export interface BattleResult {
  turns: Turn[];
  winner: Side;
}

export const MIN_POKEMON_ID = 1;
export const MAX_POKEMON_ID = 151;
export const HP_MULTIPLIER = 3;
export const CRIT_CHANCE = 0.1;
export const CRIT_MULTIPLIER = 2;

export const LEFT = 0;
export const RIGHT = 1;

export const opponentOf = (side: Side): Side => (side === LEFT ? RIGHT : LEFT);

export function randomInt(min: number, max: number, rng: Rng = Math.random): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pickTwoDistinctIds(min: number, max: number, rng: Rng = Math.random): [number, number] {
  if (max <= min) throw new RangeError(`Cannot pick two distinct ids between ${min} and ${max}`);
  const first = randomInt(min, max, rng);
  let second = randomInt(min, max - 1, rng);
  if (second >= first) second++;
  return [first, second];
}

function getStat(data: PokemonData, name: string): number {
  const entry = data.stats.find((s) => s.stat.name === name);
  if (!entry) throw new Error(`Missing stat "${name}" for ${data.name}`);
  if (!Number.isFinite(entry.base_stat) || entry.base_stat <= 0) {
    throw new Error(`Invalid stat "${name}" for ${data.name}: ${entry.base_stat}`);
  }
  return entry.base_stat;
}

export function toFighter(data: PokemonData): Fighter {
  if (data.types.length === 0) throw new Error(`Missing types for ${data.name}`);
  return {
    id: data.id,
    name: data.name,
    maxHp: getStat(data, 'hp') * HP_MULTIPLIER,
    attack: getStat(data, 'attack'),
    defense: getStat(data, 'defense'),
    speed: getStat(data, 'speed'),
    types: data.types.map((entry) => entry.type.name),
  };
}

export function calculateAttack(attacker: Fighter, defender: Fighter, rng: Rng = Math.random): Attack {
  const baseDamage = Math.max(1, attacker.attack - Math.floor(defender.defense / 2) + randomInt(0, 9, rng));
  const isCrit = rng() < CRIT_CHANCE;
  const effectiveness = getTypeEffectiveness(attacker.types, defender.types);
  const totalDamage = baseDamage * (isCrit ? CRIT_MULTIPLIER : 1) * effectiveness;
  return { damage: Math.max(1, Math.floor(totalDamage)), isCrit, effectiveness };
}

export function getFirstAttacker(left: Fighter, right: Fighter, rng: Rng = Math.random): Side {
  if (left.speed !== right.speed) return left.speed > right.speed ? LEFT : RIGHT;
  return rng() < 0.5 ? LEFT : RIGHT;
}

export function simulateBattle(left: Fighter, right: Fighter, rng: Rng = Math.random): BattleResult {
  const fighters = [left, right];
  const hp = [left.maxHp, right.maxHp];
  const turns: Turn[] = [];
  let attacker = getFirstAttacker(left, right, rng);

  while (hp[LEFT] > 0 && hp[RIGHT] > 0) {
    const defender = opponentOf(attacker);
    const attack = calculateAttack(fighters[attacker], fighters[defender], rng);
    hp[defender] = Math.max(0, hp[defender] - attack.damage);
    turns.push({ attacker, defender, ...attack, hpAfter: hp[defender] });
    attacker = defender;
  }

  return { turns, winner: hp[LEFT] > 0 ? LEFT : RIGHT };
}
