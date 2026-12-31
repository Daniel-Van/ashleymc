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
    expect(cards.fuse([{ piece: 'a', tier: 0, times: 1 }])).toBeNull();
    for (let i = 0; i < 50; i++) {
      s.cards.owned = { 'a/2': 3 };
      const won = cards.fuse([{ piece: 'a', tier: 2, times: 1 }])!.length;
      expect([cards.count('a', 2), cards.count('a', 3)]).toEqual(won ? [0, 1] : [1, 0]);
    }
  });

  it('settles every set with one spin', () => {
    const { cards, s } = life;
    const seen = new Set<boolean>();
    for (let i = 0; i < 200; i++) {
      s.cards.owned = { 'a/2': 7, 'a/3': 3, 'b/0': 4 };
      const before = cards.sets;
      expect(before.map(({ times }) => times).sort()).toEqual([1, 1, 2]);
      const won = cards.fuse(before)!;
      seen.add(won.length > 0);
      const left = { ...s.cards.owned };
      expect(left).toEqual(won.length ? { 'a/2': 1, 'a/3': 2, 'a/4': 1, 'b/0': 1, 'b/1': 1 } : { 'a/2': 3, 'a/3': 1, 'b/0': 2 });
      if (won.length) expect(won.find(({ tier }) => tier === 3)!.fresh).toBe(false);
    }
    expect(seen.size).toBe(2);
  });

  it('can never make an Eclipse', () => {
    life.s.cards.owned = { [`a/${ECLIPSE - 1}`]: 9 };
    expect(life.cards.fuse([{ piece: 'a', tier: ECLIPSE - 1, times: 1 }])).toBeNull();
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
