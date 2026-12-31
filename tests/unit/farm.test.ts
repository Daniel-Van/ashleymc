import * as fc from 'fast-check';
import { beforeEach, describe, expect, it } from 'vitest';
import { LOTS, ROLES, TOP_CROP, TOP_FROG, TOP_RANK, barsAt, prizeAt, rankAt } from '../../src/museum/farm.ts';
import { CROPS, RIPE, age, growth, harvest, tend, type Plot } from '../../src/museum/garden.ts';
import { GIFTS } from '../../src/museum/gifts.ts';
import { ITEMS, KEY, Life, MOST, RECIPES, UPGRADES, short, type ItemId } from '../../src/museum/life.ts';

let life: Life;
beforeEach(() => { life = new Life(); life.pieces = ['a', 'b', 'c', 'd']; });
const saveAs = (state: object) => { localStorage.setItem(KEY, JSON.stringify(state)); return new Life(); };
const maxed = () => {
  life.s.coins = MOST;
  for (const { id } of UPGRADES) while (life.upgrade(id)) life.s.coins = MOST;
  for (const { id } of ROLES) while (life.farm.hire(id)) life.s.coins = MOST;
  for (const crop of CROPS) while (life.farm.raise(crop)) life.s.coins = MOST;
  while (life.farm.buyLand()) life.s.coins = MOST;
};

describe('growing', () => {
  it.each(CROPS)('%s goes from bare soil to picked', (crop) => {
    let plot: Plot | null = tend(undefined, 'dig');
    plot = tend(plot!, 'plant', crop);
    for (let i = 0; i < 10 && plot!.stage < RIPE; i++) { plot = tend(plot!, 'water') ?? plot; plot = age(plot!, 1e6) ?? plot; }
    expect(plot).toMatchObject({ crop, stage: RIPE });
    expect(tend(plot!, 'pick')).toBeTruthy();
  });

  it('takes longer with every better crop, from a minute to two days', () => {
    for (let i = 1; i < CROPS.length; i++) expect(growth(CROPS[i])).toBeGreaterThan(growth(CROPS[i - 1]));
    expect(growth(CROPS[0])).toBe(60);
    expect(growth(CROPS.at(-1)!)).toBe(172_800);
    for (let i = 1; i < CROPS.length; i++) expect(harvest(CROPS[i])).toBeGreaterThan(0);
  });

  it('refuses to pick what is not ripe', () => {
    expect(tend(tend(tend(undefined, 'dig')!, 'plant', 'carrot')!, 'pick')).toBeFalsy();
  });
});

describe('gold', () => {
  it('never overflows, whatever is earned', () => {
    fc.assert(fc.property(fc.array(fc.double({ min: 0, max: 1e15, noNaN: true }), { maxLength: 30 }), (sums) => {
      for (const sum of sums) life.sold(sum);
      expect(life.s.coins).toBeLessThanOrEqual(MOST);
      expect(life.s.made).toBeLessThanOrEqual(MOST);
    }));
  });

  it('never goes below zero, whatever is bought', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 1e6 }), fc.array(fc.nat(100), { maxLength: 60 }), (coins, picks) => {
      life.s.coins = coins;
      const buys = [...UPGRADES.map(({ id }) => () => life.upgrade(id)), ...ROLES.map(({ id }) => () => life.farm.hire(id)), ...CROPS.map((crop) => () => life.farm.raise(crop)), () => life.farm.buyLand()];
      for (const pick of picks) { buys[pick % buys.length](); expect(life.s.coins).toBeGreaterThanOrEqual(0); }
    }));
  });

  it('fits in the corner of the screen', () => {
    for (let n = 1; n <= MOST; n *= 7) expect(short(n).length).toBeLessThanOrEqual(6);
  });
});

describe('prices', () => {
  it('the last crop sells for far more than the first', () => {
    expect(ITEMS[CROPS.at(-1)!].sell!).toBeGreaterThan(1000 * ITEMS[CROPS[0]].sell!);
  });

  it('each plot of land costs more than the one before and keeps its price', () => {
    const prices = LOTS.slice(1).map((_, i) => life.farm.landPrice(i + 1));
    for (let i = 1; i < prices.length; i++) expect(prices[i]).toBeGreaterThan(prices[i - 1]);
    expect(prices[0]).toBe(2000);
    expect(prices.at(-1)!).toBeGreaterThan(1e11);
    life.s.coins = prices[4];
    expect(life.farm.buyLand(5)).toBe(true);
    expect(life.s.coins).toBe(0);
    expect(life.farm.landPrice()).toBe(2000);
  });

  it('each level costs more than the last', () => {
    for (const { id, top } of UPGRADES) for (let n = 1; n < top; n++) expect(life.upgradePrice(id, n)).toBeGreaterThan(life.upgradePrice(id, n - 1));
    for (const { id } of ROLES) for (let n = 1; n < TOP_FROG; n++) expect(life.farm.frogPrice(id, n)).toBeGreaterThan(life.farm.frogPrice(id, n - 1));
    for (const crop of CROPS) for (let n = 1; n < TOP_CROP; n++) expect(life.farm.cropPrice(crop, n)).toBeGreaterThan(life.farm.cropPrice(crop, n - 1));
  });

  it('nothing can be bought and sold straight back for more', () => {
    maxed();
    life.s.farm.rank = TOP_RANK;
    for (const [id, { buy }] of Object.entries(ITEMS)) if (buy && ITEMS[id as ItemId].sell) expect(life.worth(id as ItemId)).toBeLessThanOrEqual(buy);
  });

  it('every price is within reach of the gold cap', () => {
    const prices = [
      ...UPGRADES.map(({ id, top }) => life.upgradePrice(id, top - 1)), ...ROLES.map(({ id }) => life.farm.frogPrice(id, TOP_FROG - 1)),
      ...CROPS.map((crop) => life.farm.cropPrice(crop, TOP_CROP - 1)), ...GIFTS.map(({ price }) => price ?? 0),
    ];
    expect(Math.max(...prices)).toBeLessThanOrEqual(MOST);
    expect(life.farm.landPrice(LOTS.length - 1)).toBeLessThanOrEqual(MOST);
  });

  it('dishes only need things that exist', () => {
    for (const { makes, needs } of RECIPES) for (const id of [makes, ...Object.keys(needs)]) expect(ITEMS).toHaveProperty(id);
  });
});

describe('finishing the farm', () => {
  it('sells everything for gold, but only counts as finished at the highest level', () => {
    maxed();
    expect(life.farm.done).toBeLessThan(1);
    expect(life.farm.done).toBeGreaterThan(0.8);
    for (const { id } of ROLES) expect(life.farm.level(id)).toBe(TOP_FROG);
    expect(life.farm.full).toBe(true);
  });

  it('reaches exactly 100% and gives the secret', () => {
    expect(life.farm.done).toBeLessThan(0.05);
    maxed();
    life.farm.count('goldlotus', 1e9);
    expect(life.s.farm.rank).toBe(TOP_RANK);
    expect(life.farm.done).toBe(1);
    expect(life.s.secrets).toContain('farm');
  });
});

describe('farm levels', () => {
  it('pay gold and bars, and make everything earn more and go faster', () => {
    const before = { ...life.s, look: life.lookPay(1), lotus: life.worth('goldlotus'), pace: life.boost.pace, frog: life.farm.pace('dig', 5), bars: life.s.cards.bars };
    life.farm.count('carrot', 30);
    expect(life.s.farm.rank).toBe(1);
    expect(life.s.coins).toBe(before.coins + prizeAt(0));
    expect(life.s.cards.bars).toBe(before.bars + barsAt(0));
    expect(life.lookPay(1)).toBeGreaterThan(before.look);
    expect(life.worth('goldlotus')).toBeGreaterThan(before.lotus);
    expect(life.boost.pace).toBeGreaterThan(before.pace);
    expect(life.farm.pace('dig', 5)).toBeGreaterThan(before.frog);
  });

  it('each need more than the last and pay more', () => {
    for (let rank = 1; rank < TOP_RANK; rank++) { expect(rankAt(rank)).toBeGreaterThan(rankAt(rank - 1)); expect(prizeAt(rank)).toBeGreaterThan(prizeAt(rank - 1)); }
  });
});

describe('time away', () => {
  const crew = { dig: 9, water: 9, plant: 9, pick: 9, sell: 9 };

  it('never brings in more than the jar holds', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 1e8 }), fc.integer({ min: 0, max: 4 }), (seconds, jar) => {
      const one = new Life(false);
      Object.assign(one.s.farm, { crew: { ...crew }, lots: [0, 1, 2, 3], crops: { carrot: 5, tulip: 5, strawberry: 5, tomato: 5 }, seed: 'tomato' });
      one.s.levels.jar = jar;
      const before = one.s.coins + one.farm.crateWorth;
      let prizes = 0;
      one.cheer = (_, coins) => { prizes += coins; };
      one.farm.away(seconds);
      const got = one.s.coins + one.farm.crateWorth - before;
      expect(got).toBeLessThanOrEqual((one.farm.jar + prizes) * 1.0001 + 1);
      if (prizes) expect(one.s.coins).toBeGreaterThan(prizes * 0.5);
    }), { numRuns: 12 });
  });

  it.each([1, 5, 9, 20])('never leaves a farm with frogs at level %i broke', (level) => {
    for (let i = 0; i < 15; i++) {
      const one = new Life(false);
      one.s.coins = 50;
      Object.assign(one.s.farm, { crew: { dig: level, water: level, plant: level, pick: level, sell: level }, lots: [0, 1, 2, 3], order: { crop: 'carrot', n: 500 } });
      one.farm.away(86_400);
      expect(one.s.coins).toBeGreaterThan(50);
    }
  }, 20_000);

  it('keeps the worth of what was already in the crate', () => {
    Object.assign(life.s.farm, { crew: { sell: 1 }, crate: { moonflower: 2 }, order: { crop: 'carrot', n: 1 } });
    const before = life.s.coins + life.farm.crateWorth;
    life.farm.away(86_400);
    expect(life.s.coins + life.farm.crateWorth).toBeGreaterThanOrEqual(before);
  });
});

describe('saves', () => {
  const old = { day: 9, minute: 600, coins: 9e12, made: 9e13, can: 0, bag: { hoe: 1, can: 1 }, held: 'hoe', plots: {}, farm: { plots: {}, lots: [0, 1], crew: { dig: 12 }, crate: {}, seed: 'melon' }, levels: { value: 9 } };

  it('come back the same', () => {
    life.s.coins = 1234;
    life.farm.raise('tomato');
    life.save();
    expect(new Life().s).toEqual(life.s);
  });

  it('from before the longer farm keep what was bought, with less gold', () => {
    const { s } = saveAs(old);
    expect(s).toMatchObject({ day: 9, coins: 250_000, levels: { value: 9 }, farm: { lots: [0, 1], crew: { dig: 12 } } });
    expect(s.farm.crops.melon).toBe(1);
    expect(JSON.parse(localStorage.getItem(`${KEY}-before`)!).coins).toBe(9e12);
  });

  it('from the old map bring their crops along', () => {
    const plot = { crop: 'carrot', stage: 2, left: 5, wet: true };
    const old = { ...life.s, map: undefined, plots: { '4,14': plot, '11,17': plot, '18,33': plot, '25,29': plot, '47,23': plot, '96,33': plot, '50,10': plot } };
    const { s } = saveAs(old);
    expect(Object.keys(s.plots).sort()).toEqual(['17,60', '24,46', '31,49', '43,58', '50,54', '74,70']);
    localStorage.setItem(KEY, JSON.stringify(s));
    expect(new Life().s.plots).toEqual(s.plots);
  });

  it('drop a broken plant instead of starting over', () => {
    const { s } = saveAs({ ...old, map: 2, plots: { '24,46': { crop: 7, stage: 1, left: 5, wet: true }, '25,46': { crop: 'carrot', stage: 1, left: 5, wet: true } } });
    expect(s.day).toBe(9);
    expect(Object.keys(s.plots)).toEqual(['25,46']);
  });

  it('are only moved over once', () => {
    const first = saveAs(old);
    first.s.coins = 5e6;
    first.save();
    expect(new Life().s.coins).toBe(5e6);
  });

  it.each([['nonsense', '{{{'], ['null', 'null'], ['a list', '[]'], ['a number', '7'], ['half a save', '{"day":3}']])('survive %s', (_, text) => {
    localStorage.setItem(KEY, text);
    expect(new Life().s).toMatchObject({ day: 1, coins: 15 });
  });

  it('survive any one field being wrong', () => {
    fc.assert(fc.property(fc.constantFrom(...Object.keys(life.s)), fc.oneof(fc.string(), fc.double(), fc.boolean(), fc.constantFrom(null, [], {}, 1e308, -1)), (key, junk) => {
      const { s } = saveAs({ ...life.s, [key]: junk });
      expect(Number.isFinite(s.coins) && s.coins >= 0 && s.coins <= MOST).toBe(true);
      expect(new Life(false).farm.done).toBeGreaterThanOrEqual(0);
    }), { numRuns: 300 });
  });
});

describe('days', () => {
  it('bring the paintings back', () => {
    life.look('a');
    life.sold(5000);
    life.s.minute = 1300;
    life.sleep();
    expect(life.s).toMatchObject({ day: 2, looked: [], made: 0 });
    expect(life.look('a').coins).toBeGreaterThan(0);
  });

  it('only end after bedtime', () => { life.sleep(); expect(life.s.day).toBe(1); });
});

describe('orders', () => {
  it('pay more than selling the same crops', () => {
    const { crop, n, pay } = life.farm.order;
    expect(life.farm.fillOrder()).toBeFalsy();
    life.give(crop, n);
    expect(life.farm.fillOrder()).toBeTruthy();
    expect(life.count(crop)).toBe(0);
    expect(pay).toBeGreaterThan(n * life.worth(crop));
  });
});

describe('things', () => {
  it('cook, buy and wear', () => {
    const { makes, needs } = RECIPES[0];
    expect(life.cook(makes)).toBe(false);
    for (const [id, n] of Object.entries(needs)) life.give(id as ItemId, n);
    expect(life.cook(makes)).toBe(true);
    life.s.coins = MOST;
    for (const { id, price } of GIFTS) if (price !== undefined) { expect(life.buyGift(id)).toBe(true); expect(life.buyGift(id)).toBe(false); }
  });

  it('give each secret once', () => {
    for (let i = 0; i < 9; i++) life.repeat('flush', 'flush', 5);
    expect(life.s.secrets.filter((id) => id === 'flush')).toHaveLength(1);
  });
});

describe('the welcome gift', () => {
  it('starts a beginner with gold, three frogs and a field to pick, once', () => {
    const { coins } = life.s;
    expect(life.welcome()).toBe(true);
    expect(life.s.coins).toBe(coins + 10_000);
    expect(life.s.farm.crew).toEqual({ dig: 1, plant: 1, water: 1 });
    expect(Object.values(life.s.farm.plots).filter(({ stage }) => stage === RIPE)).toHaveLength(40);
    const after = structuredClone(life.s);
    expect(life.welcome()).toBe(false);
    expect({ ...life.s, at: 0 }).toEqual({ ...after, at: 0 });
    expect(new Life().welcome()).toBe(false);
  });

  it('never takes anything from someone who already plays', () => {
    life.s.farm.crew.dig = 4;
    life.s.farm.plots['12,25'] = { crop: 'tomato', stage: 1, left: 9, wet: true };
    life.welcome();
    expect(life.s.farm.crew.dig).toBe(4);
    expect(life.s.farm.plots['12,25'].crop).toBe('tomato');
  });

  it('skips a farm that is already well on its way', () => {
    life.s.farm.rank = 12;
    expect(life.welcome()).toBe(false);
    expect(life.s.coins).toBe(15);
  });

  it('pays extra the first time each painting is seen, and says so beforehand', () => {
    const promised = life.nextLook;
    expect(life.look('a').coins).toBe(promised);
    expect(promised).toBeGreaterThan(3000);
  });
});
