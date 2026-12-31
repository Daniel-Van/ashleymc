import { expect, test } from 'vitest';
import { Companion } from '../../src/museum/companion.ts';
import type { Pose } from '../../src/museum/kit.ts';
import { faint } from '../../src/museum/poses.ts';
import { BED } from '../../src/museum/washroom.ts';

const BEDTIME: Pose = { x: 50, y: 50, z: 60, dir: 'down', cut: BED, asleep: true, off: [90, 50] };

test('five quick pats make it grow, slow ones do not', () => {
  const frog = new Companion();
  expect([0, 3, 6, 9, 12, 15].map((at) => frog.pat(at)).includes(true)).toBe(false);
  expect([20, 20.4, 20.8, 21.2, 21.6].map((at) => frog.pat(at))).toEqual([false, false, false, false, true]);
  frog.grow();
  expect(frog.big).toBe(true);
  frog.update(61);
  expect(frog.big).toBe(false);
});

test('only the secret word is kept from the other keys', () => {
  const frog = new Companion();
  expect([...'xribbit'].map((key) => frog.hear(key).part)).toEqual([false, false, true, true, true, true, true]);
  expect([...'Ribbit'].map((key) => frog.hear(key).whole).at(-1)).toBe(true);
  expect(frog.hear('w')).toEqual({ part: false, whole: false });
});

test('climbs into bed once she has settled, and out again', () => {
  const frog = new Companion();
  expect(frog.climb(BEDTIME, false, 0.4)).toBe(false);
  expect(frog.perched).toBe(0);
  const landed = Array.from({ length: 8 }, () => frog.climb(BEDTIME, true, 0.1));
  expect(landed.filter(Boolean)).toHaveLength(1);
  for (let i = 0; i < 8; i++) frog.climb(null, true, 0.1);
  expect(frog.perched).toBe(0);
});

test('stays near her while she lies on the floor', () => {
  const frog = new Companion();
  frog.call(100, 100, 'down');
  for (let t = 2; t < 9; t += 0.05) frog.fret(100, 100, 98, t, 0.05);
  expect(Math.hypot(frog.pet.x - 92, frog.pet.y - 106)).toBeLessThan(40);
});

test('a faint never jumps from one moment to the next', () => {
  for (let t = 0.02; t < 3; t += 0.02) {
    const [before, after] = [faint(t - 0.02), faint(t)];
    expect(Math.abs(after.angle - before.angle)).toBeLessThan(0.16);
    expect(Math.abs(after.sink - before.sink)).toBeLessThan(1.2);
  }
  expect(faint(9)).toMatchObject({ angle: Math.PI / 2, over: 1, bump: 0 });
});
