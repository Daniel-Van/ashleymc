import * as fc from 'fast-check';
import { expect, test } from 'vitest';
import { findPath, landing, lands, tileAt, type Point } from '../../src/museum/walk.ts';

const plan = (...lines: string[]) => ({ cols: lines[0].length, rows: lines.length, solid: Uint8Array.from(lines.join(''), (c) => Number(c !== '.')) });
const middle = (cx: number, cy: number): Point => [cx * 16 + 8, cy * 16 + 11];
const go = (ground: ReturnType<typeof plan>, from: Point, to: Point) => findPath(ground, from, to, (x, y) => lands(ground, x, y));

test('an open floor is crossed in one straight line', () => {
  expect(go(plan('.....', '.....', '.....'), middle(0, 0), middle(4, 2))).toEqual([middle(4, 2)]);
});

test('walks around a wall, not through it', () => {
  const ground = plan('.....', '.###.', '.....');
  const path = go(ground, middle(2, 0), middle(2, 2));
  expect(path.at(-1)).toEqual(middle(2, 2));
  expect(path.length).toBeGreaterThan(1);
});

test('gets as close as it can to somewhere closed off', () => {
  expect(go(plan('..#..', '..#..', '..#..'), middle(0, 1), middle(4, 1)).at(-1)).toEqual(middle(1, 1));
});

test('stays put when she is already there', () => {
  expect(go(plan('...', '...'), middle(1, 1), middle(1, 1))).toEqual([middle(1, 1)]);
});

test('no step ever ends inside something', () => {
  const size = 8;
  fc.assert(fc.property(fc.array(fc.boolean(), { minLength: size * size, maxLength: size * size }), fc.nat(63), fc.nat(63), (walls, a, b) => {
    const ground = { cols: size, rows: size, solid: Uint8Array.from(walls, (wall, i) => Number(wall && i !== a)) };
    const at = (i: number) => middle(i % size, Math.floor(i / size));
    for (const [x, y] of go(ground, at(a), at(b))) expect(ground.solid[tileAt(ground, x, y)]).toBe(0);
  }));
});

test('lands on the nearest free floor, or nowhere', () => {
  const [x, y] = landing(plan('##..', '##..', '##..'), ...middle(1, 1), 60)!;
  expect(x).toBeGreaterThan(32);
  expect(Math.abs(y - middle(1, 1)[1])).toBeLessThan(16);
  expect(landing(plan('##', '##'), ...middle(0, 0), 60)).toBeNull();
});
