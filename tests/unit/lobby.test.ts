import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { crowd } from '../load/crowd.ts';
import { Lobby, SEATS, houseOn } from '../../server/src/lobby.ts';

const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

async function fill(people: number, deepest: number, seed = 1) {
  const houses = new Map<number, number>();
  const lobby = new Lobby(deepest, seeded(seed), () => 0);
  let out = 0;
  let steps = 0;
  for (let i = 0; i < people; i++) {
    const house = await lobby.seat(async (n) => { steps++; const held = houses.get(n) ?? 0; if (held >= SEATS) return false; houses.set(n, held + 1); return true; });
    if (!house) out++;
  }
  return { houses, out, steps: steps / people };
}

describe('lobby', () => {
  it('keeps a small group in one house', async () => {
    const { houses } = await fill(SEATS, 7);
    expect([...houses]).toEqual([[1, SEATS]]);
  });

  it('numbers every house on a floor once', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 40 }), fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true }), (floor, roll) => {
      const house = houseOn(floor, roll);
      expect(house).toBeGreaterThanOrEqual(2 ** floor);
      expect(house).toBeLessThan(2 ** (floor + 1));
    }));
  });

  it('never overfills a house and turns nobody away while floors are spare', async () => {
    await fc.assert(fc.asyncProperty(fc.integer({ min: 1, max: 6000 }), fc.integer({ min: 1, max: 1e6 }), async (people, seed) => {
      const { houses, out } = await fill(people, 12, seed);
      expect(Math.max(...houses.values())).toBeLessThanOrEqual(SEATS);
      expect(out).toBe(0);
    }), { numRuns: 25 });
  });

  it('finds a seat when only half the bottom floor is free', async () => {
    const lobby = new Lobby(7, seeded(3), () => 0);
    for (let i = 0; i < 500; i++) expect(await lobby.seat(async (n) => n >= 128 && n % 2 === 0)).toBeGreaterThan(0);
  });

  it('says full once every floor is full', async () => {
    const { houses, out } = await fill(5000, 2);
    expect(Math.max(...houses.keys())).toBeLessThan(8);
    expect(out).toBeGreaterThanOrEqual(5000 - 7 * SEATS);
  });

  it('goes back to the first house after a quiet spell', async () => {
    let now = 0;
    const lobby = new Lobby(10, seeded(3), () => now);
    await lobby.seat(async (house) => house >= 32);
    expect(lobby.start).toBe(5);
    now = 60_000;
    expect(lobby.start).toBe(3);
    now = 1e9;
    expect(await lobby.seat(async () => true)).toBe(1);
  });
});

describe('crowd', () => {
  it('matches seating people one at a time', async () => {
    const real = await fill(100_000, 13);
    const guess = crowd(100_000, 400, 14);
    expect(guess.open / real.houses.size).toBeCloseTo(1, 1);
  });

  it('seats a hundred billion people', () => {
    const { seated, floors, steps } = crowd(1e11);
    expect(seated / 1e11).toBeCloseTo(1, 6);
    expect(floors).toBeLessThan(36);
    expect(steps).toBeLessThan(12);
  });
});
