import { describe, expect, it } from 'vitest';
import {
  calculateAttack,
  getFirstAttacker,
  MAX_POKEMON_ID,
  MIN_POKEMON_ID,
  opponentOf,
  pickTwoDistinctIds,
  randomInt,
  simulateBattle,
  toFighter,
  type Fighter,
  type PokemonData,
  type Rng,
} from './logic';

const rngSequence = (...values: number[]): Rng => {
  let i = 0;
  return () => values[i++ % values.length];
};

const seededRng =
  (seed: number): Rng =>
  () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

const makeFighter = (overrides: Partial<Fighter> = {}): Fighter => ({
  id: 1,
  name: 'test',
  maxHp: 100,
  attack: 50,
  defense: 40,
  speed: 50,
  types: ['normal'],
  ...overrides,
});

const makePokemonData = (stats: Record<string, number>, types = ['electric']): PokemonData => ({
  id: 25,
  name: 'pikachu',
  stats: Object.entries(stats).map(([name, base_stat]) => ({ base_stat, stat: { name } })),
  types: types.map((name) => ({ type: { name } })),
});

describe('randomInt', () => {
  it('covers both ends of the range', () => {
    expect(randomInt(0, 9, () => 0)).toBe(0);
    expect(randomInt(0, 9, () => 0.9999)).toBe(9);
    expect(randomInt(1, 151, () => 0.9999)).toBe(151);
  });
});

describe('pickTwoDistinctIds', () => {
  it('shifts the second id when it collides with the first', () => {
    expect(pickTwoDistinctIds(MIN_POKEMON_ID, MAX_POKEMON_ID, () => 0)).toEqual([
      MIN_POKEMON_ID,
      MIN_POKEMON_ID + 1,
    ]);
  });

  it('can return the highest id', () => {
    expect(pickTwoDistinctIds(MIN_POKEMON_ID, MAX_POKEMON_ID, rngSequence(0, 0.9999))).toEqual([
      MIN_POKEMON_ID,
      MAX_POKEMON_ID,
    ]);
  });

  it('always returns two different ids in range', () => {
    const rng = seededRng(42);
    for (let i = 0; i < 1000; i++) {
      const [a, b] = pickTwoDistinctIds(MIN_POKEMON_ID, MAX_POKEMON_ID, rng);
      expect(a).not.toBe(b);
      for (const id of [a, b]) {
        expect(id).toBeGreaterThanOrEqual(MIN_POKEMON_ID);
        expect(id).toBeLessThanOrEqual(MAX_POKEMON_ID);
      }
    }
  });

  it('works with the smallest valid range', () => {
    expect(pickTwoDistinctIds(5, 6, () => 0)).toEqual([5, 6]);
    expect(pickTwoDistinctIds(5, 6, () => 0.9999)).toEqual([6, 5]);
  });

  it('throws when the range has fewer than two ids', () => {
    expect(() => pickTwoDistinctIds(5, 5)).toThrow(RangeError);
    expect(() => pickTwoDistinctIds(6, 5)).toThrow(RangeError);
  });
});

describe('toFighter', () => {
  it('maps stats and multiplies hp by 3', () => {
    const data = makePokemonData({ hp: 35, attack: 55, defense: 40, speed: 90, 'special-attack': 50 });
    expect(toFighter(data)).toEqual({
      id: 25,
      name: 'pikachu',
      maxHp: 105,
      attack: 55,
      defense: 40,
      speed: 90,
      types: ['electric'],
    });
  });

  it('keeps both types', () => {
    const data = makePokemonData({ hp: 45, attack: 49, defense: 49, speed: 45 }, ['grass', 'poison']);
    expect(toFighter(data).types).toEqual(['grass', 'poison']);
  });

  it('throws when there are no types', () => {
    const data = makePokemonData({ hp: 35, attack: 55, defense: 40, speed: 90 }, []);
    expect(() => toFighter(data)).toThrow(/types/);
  });

  it('throws when a stat is missing', () => {
    expect(() => toFighter(makePokemonData({ hp: 35, attack: 55, defense: 40 }))).toThrow(/speed/);
  });

  it.each([0, -10, Number.NaN])('throws when a stat is %s', (value) => {
    expect(() => toFighter(makePokemonData({ hp: value, attack: 55, defense: 40, speed: 90 }))).toThrow(
      /Invalid stat "hp"/,
    );
  });
});

describe('calculateAttack', () => {
  const attacker = makeFighter({ attack: 50 });
  const defender = makeFighter({ defense: 40 });

  it('uses attack - floor(defense / 2) + random bonus', () => {
    expect(calculateAttack(attacker, defender, rngSequence(0, 0.5))).toEqual({
      damage: 30,
      isCrit: false,
      effectiveness: 1,
    });
    expect(calculateAttack(attacker, defender, rngSequence(0.9999, 0.5))).toEqual({
      damage: 39,
      isCrit: false,
      effectiveness: 1,
    });
  });

  it('floors half of an odd defense', () => {
    expect(calculateAttack(attacker, makeFighter({ defense: 41 }), rngSequence(0, 0.5)).damage).toBe(30);
  });

  it('doubles damage on a crit', () => {
    expect(calculateAttack(attacker, defender, rngSequence(0, 0.05))).toEqual({
      damage: 60,
      isCrit: true,
      effectiveness: 1,
    });
  });

  it('does not crit at exactly the threshold', () => {
    expect(calculateAttack(attacker, defender, rngSequence(0, 0.1)).isCrit).toBe(false);
  });

  it('never goes below 1', () => {
    const weak = makeFighter({ attack: 5 });
    const tank = makeFighter({ defense: 200 });
    expect(calculateAttack(weak, tank, rngSequence(0, 0.5)).damage).toBe(1);
    expect(calculateAttack(weak, tank, rngSequence(0, 0)).damage).toBe(2);
  });

  it('doubles damage for a strong type', () => {
    const fire = makeFighter({ types: ['fire'] });
    const grass = makeFighter({ types: ['grass'] });
    expect(calculateAttack(fire, grass, rngSequence(0, 0.5))).toEqual({
      damage: 60,
      isCrit: false,
      effectiveness: 2,
    });
  });

  it('combines a crit with a strong type', () => {
    const fire = makeFighter({ types: ['fire'] });
    const grass = makeFighter({ types: ['grass'] });
    expect(calculateAttack(fire, grass, rngSequence(0, 0.05)).damage).toBe(120);
  });

  it('halves damage for a weak type and rounds down', () => {
    const fire = makeFighter({ types: ['fire'] });
    const water = makeFighter({ types: ['water'] });
    expect(calculateAttack(fire, water, rngSequence(0.15, 0.5))).toEqual({
      damage: 15,
      isCrit: false,
      effectiveness: 0.5,
    });
  });

  it('still deals 1 damage when the type has no effect', () => {
    const electric = makeFighter({ types: ['electric'] });
    const ground = makeFighter({ types: ['ground'] });
    expect(calculateAttack(electric, ground, rngSequence(0, 0.5))).toEqual({
      damage: 1,
      isCrit: false,
      effectiveness: 0,
    });
  });
});

describe('getFirstAttacker', () => {
  it('picks the faster fighter', () => {
    expect(getFirstAttacker(makeFighter({ speed: 90 }), makeFighter({ speed: 30 }), () => 0.9)).toBe(0);
    expect(getFirstAttacker(makeFighter({ speed: 30 }), makeFighter({ speed: 90 }), () => 0)).toBe(1);
  });

  it('uses rng on a speed tie', () => {
    const a = makeFighter({ speed: 50 });
    const b = makeFighter({ speed: 50 });
    expect(getFirstAttacker(a, b, () => 0.2)).toBe(0);
    expect(getFirstAttacker(a, b, () => 0.8)).toBe(1);
  });
});

describe('simulateBattle', () => {
  it('plays out a known battle', () => {
    const a = makeFighter({ maxHp: 30, attack: 20, defense: 10, speed: 10 });
    const b = makeFighter({ maxHp: 30, attack: 15, defense: 10, speed: 5 });

    expect(simulateBattle(a, b, () => 0.5)).toEqual({
      winner: 0,
      turns: [
        { attacker: 0, defender: 1, damage: 20, isCrit: false, effectiveness: 1, hpAfter: 10 },
        { attacker: 1, defender: 0, damage: 15, isCrit: false, effectiveness: 1, hpAfter: 15 },
        { attacker: 0, defender: 1, damage: 20, isCrit: false, effectiveness: 1, hpAfter: 0 },
      ],
    });
  });

  it('lets the slower fighter win if it hits harder', () => {
    const a = makeFighter({ maxHp: 30, attack: 10, defense: 10, speed: 99 });
    const b = makeFighter({ maxHp: 30, attack: 60, defense: 10, speed: 1 });
    const result = simulateBattle(a, b, () => 0.5);
    expect(result.turns[0].attacker).toBe(0);
    expect(result.winner).toBe(1);
  });

  it('keeps every battle consistent', () => {
    const rng = seededRng(7);
    for (let i = 0; i < 300; i++) {
      const a = makeFighter({
        maxHp: randomInt(30, 750, rng),
        attack: randomInt(5, 150, rng),
        defense: randomInt(5, 200, rng),
        speed: randomInt(5, 150, rng),
      });
      const b = makeFighter({
        maxHp: randomInt(30, 750, rng),
        attack: randomInt(5, 150, rng),
        defense: randomInt(5, 200, rng),
        speed: randomInt(5, 150, rng),
      });
      const { turns, winner } = simulateBattle(a, b, rng);
      const hp = [a.maxHp, b.maxHp];

      turns.forEach((turn, index) => {
        if (index > 0) expect(turn.attacker).toBe(opponentOf(turns[index - 1].attacker));
        expect(turn.defender).toBe(opponentOf(turn.attacker));
        expect(turn.damage).toBeGreaterThanOrEqual(1);
        hp[turn.defender] = Math.max(0, hp[turn.defender] - turn.damage);
        expect(turn.hpAfter).toBe(hp[turn.defender]);
        if (index < turns.length - 1) expect(turn.hpAfter).toBeGreaterThan(0);
      });

      const last = turns[turns.length - 1];
      expect(last.hpAfter).toBe(0);
      expect(winner).toBe(last.attacker);
    }
  });
});
