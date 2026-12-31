import * as fc from 'fast-check';
import { beforeEach, describe, expect, it } from 'vitest';
import { hallRows } from '../../src/museum/gallery.ts';
import { Life, MOST } from '../../src/museum/life.ts';
import { GRANDEST, liftPrice, printPay, printPrice } from '../../src/museum/prints.ts';

const wall = fc.integer({ min: 1, max: 100 });
let life: Life;
beforeEach(() => { life = new Life(); life.pieces = ['a', 'b', 'c', 'd']; });

describe('print prices', () => {
  it('are all different and each is higher than the last, up to a hundred paintings', () => {
    fc.assert(fc.property(wall, (n) => {
      const prices = Array.from({ length: n }, (_, i) => printPrice(i, n));
      for (let i = 1; i < n; i++) expect(prices[i]).toBeGreaterThan(prices[i - 1]);
      expect(liftPrice(prices[n - 1], GRANDEST - 1)).toBeLessThanOrEqual(MOST);
    }));
  });

  it('rise with every level, and so does what a print earns', () => {
    for (let grade = 1; grade < GRANDEST; grade++) {
      if (grade > 1) expect(liftPrice(20_000, grade)).toBeGreaterThan(liftPrice(20_000, grade - 1));
      expect(printPay(20_000, grade + 1)).toBeGreaterThan(printPay(20_000, grade));
    }
  });
});

describe('the gallery', () => {
  it('has a place for every painting', () => {
    fc.assert(fc.property(wall, (n) => { expect(hallRows(n).reduce((sum, row) => sum + row, 0)).toBe(n); }));
  });

  it('sells each print once and only for the full price', () => {
    life.s.coins = life.printPrice('b') - 1;
    expect(life.buyPrint('b')).toBe(false);
    life.s.coins++;
    expect(life.buyPrint('b')).toBe(true);
    expect(life.s).toMatchObject({ coins: 0, prints: ['b'] });
    life.s.coins = MOST;
    expect(life.buyPrint('b')).toBe(false);
  });

  it('only improves prints that are hers, up to the top', () => {
    life.s.coins = MOST;
    expect(life.lift('a')).toBe(false);
    life.buyPrint('a');
    for (let i = 1; i < GRANDEST; i++) { life.s.coins = MOST; expect(life.lift('a')).toBe(true); }
    life.s.coins = MOST;
    expect(life.lift('a')).toBe(false);
    expect(life.grade('a')).toBe(GRANDEST);
  });

  it('pays while she plays and while she is gone, but not forever', () => {
    life.s.coins = MOST;
    life.buyPrint('d');
    life.s.coins = 0;
    for (let i = 0; i < 600; i++) life.collect(0.1);
    expect(life.s.coins / (life.galleryPay * 60)).toBeCloseTo(1, 1);
    life.s.coins = 0;
    const month = life.away(30 * 86_400);
    expect(month).toBeGreaterThan(0);
    expect(life.away(60 * 86_400)).toBe(month);
  });

  it('makes looking at paintings pay more', () => {
    const plain = life.look('a').coins;
    Object.assign(life.s, { coins: MOST, looked: [] });
    life.buyPrint('d');
    life.s.coins = 0;
    expect(life.look('a').coins).toBeGreaterThan(plain * 1.3);
  });
});
