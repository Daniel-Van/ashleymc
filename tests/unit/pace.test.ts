import { expect, test } from 'vitest';
import * as fc from 'fast-check';
import { fillWhere, kept, waves } from '../../src/museum/art';
import { Pace } from '../../src/museum/pace';

const play = (pace: Pace, scale: number, seconds: number, turn: (grain: number) => number) => {
  for (let t = 0; t < seconds;) {
    const spent = turn(pace.grain(scale));
    pace.slow(spent, scale);
    t += spent;
  }
};

test('a quick computer keeps the full picture', () => {
  const pace = new Pace();
  play(pace, 4, 60, () => 1 / 60);
  expect(pace.grain(4)).toBe(4);
});

test('a slow computer gets a coarser picture, and keeps it', () => {
  const pace = new Pace();
  play(pace, 5, 60, (grain) => 0.012 * grain);
  expect(pace.grain(5)).toBe(2);
});

test('a phone held at 30 a second gets its full picture back', () => {
  const pace = new Pace();
  play(pace, 6, 60, () => 1 / 30);
  expect(pace.grain(6)).toBe(6);
});

test('coming back to a sleeping tab changes nothing', () => {
  const pace = new Pace();
  play(pace, 4, 60, () => 5);
  expect(pace.grain(4)).toBe(4);
});

test('the picture never gets coarser than two dots', () => {
  fc.assert(fc.property(fc.integer({ min: 1, max: 12 }), fc.array(fc.double({ min: 0.001, max: 1, noNaN: true }), { maxLength: 400 }), (scale, turns) => {
    const pace = new Pace();
    for (const spent of turns) pace.slow(spent, scale);
    expect(pace.grain(scale)).toBeGreaterThanOrEqual(Math.min(scale, 2));
    expect(pace.grain(scale)).toBeLessThanOrEqual(scale);
  }));
});

test('kept things are made once and never pile up', () => {
  const sums = kept<number>(3);
  let made = 0;
  const get = (key: string) => sums(key, () => ++made);
  expect([get('a'), get('a'), get('b'), get('c')]).toEqual([1, 1, 2, 3]);
  get('d');
  expect(get('a')).toBe(5);
});

test('filling by runs paints the same dots as one at a time', () => {
  fc.assert(fc.property(fc.array(fc.array(fc.boolean(), { minLength: 9, maxLength: 9 }), { minLength: 1, maxLength: 6 }), (rows) => {
    const painted = rows.map((row) => row.map(() => false));
    const ctx = { fillStyle: '', fillRect: (x: number, y: number, w: number, h = 1) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) painted[j][i] = true; } };
    fillWhere(ctx as unknown as CanvasRenderingContext2D, '#fff', [0, 0, 9, rows.length], (x, y) => rows[y][x]);
    expect(painted).toEqual(rows);
  }));
});

test('path edges read the same from the table', () => {
  const edge = waves(40);
  for (const v of [0, 7, 39, 40, 90, -3, 2.5]) expect(edge(v)).toBeCloseTo(Math.sin(v / 7) * 1.5 + Math.sin(v / 3) * 0.8, 10);
});

test('a second step that does not help keeps the first', () => {
  const pace = new Pace();
  play(pace, 8, 60, (grain) => (grain > 4 ? 0.08 : 0.04));
  expect(pace.grain(8)).toBe(4);
});
