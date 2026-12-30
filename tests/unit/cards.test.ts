import { beforeEach, describe, expect, it } from 'vitest';
import { ECLIPSE, ODDS, SURE, TIERS, roll } from '../../src/museum/cards.ts';
import { Life } from '../../src/museum/life.ts';

let life: Life;
beforeEach(() => { life = new Life(false); life.pieces = ['a', 'b', 'c', 'd', 'e']; });
const open = () => { life.cards.open(); return life.cards.pick(0); };

describe('crates', () => {
  it('pay out at the odds on the board', () => {
    const n = 400_000;
    const hits = TIERS.map(() => 0);
    for (let i = 0; i < n; i++) hits[roll()]++;
    ODDS.forEach((text, tier) => {
      const [some, outOf] = text.split(' in ').map(Number);
      expect(hits[tier] / n / (some / outOf)).toBeCloseTo(1, 1);
    });
  });

  it('always give a first Eclipse in time', () => {
    for (let player = 0; player < 40; player++) {
      const one = new Life(false);
      one.pieces = ['a', 'b', 'c', 'd', 'e'];
      for (let i = 0; i < SURE; i++) { one.s.cards.bars = 9; one.s.coins = 1e9; one.cards.open(); one.cards.pick(0); }
      expect(one.s.cards.eclipses.length).toBeGreaterThan(0);
    }
  });

  it('keep an opened crate until a pack is picked', () => {
    const crate = life.cards.open();
    expect(life.cards.open()).toEqual(crate);
    expect(life.s.cards.opened).toBeLessThanOrEqual(1);
  });

  it('stay shut without gold', () => {
    open();
    Object.assign(life.s, { coins: 0 });
    life.s.cards.bars = 0;
    expect(life.cards.open()).toBeNull();
  });

  it('name every card', () => { expect(TIERS[ECLIPSE]).toBe('Eclipse'); expect(ODDS).toHaveLength(TIERS.length); });
});

describe('fusing', () => {
  it('costs three to win, two to lose', () => {
    const { cards, s } = life;
    expect(cards.fuse('a', 0)).toBeNull();
    for (let i = 0; i < 50; i++) {
      s.cards.owned = { 'a/2': 3 };
      const won = cards.fuse('a', 2);
      expect([cards.count('a', 2), cards.count('a', 3)]).toEqual(won ? [0, 1] : [1, 0]);
    }
  });

  it('can never make an Eclipse', () => {
    life.s.cards.owned = { [`a/${ECLIPSE - 1}`]: 9 };
    expect(life.cards.fuse('a', ECLIPSE - 1)).toBeNull();
    expect(life.cards.threes).toEqual([]);
  });
});

describe('paintings', () => {
  it('pay more for each one, once a day', () => {
    const pays = life.pieces.map((piece) => life.look(piece).coins);
    expect([...pays].sort((a, b) => a - b)).toEqual(pays);
    expect(life.look('a').coins).toBe(0);
  });
});
