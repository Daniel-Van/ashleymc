import { expect, test } from './play.ts';

test('the museum opens @smoke', async ({ play }) => {
  await play.open();
  expect(await play.page.evaluate(() => window.museum.game.place)).toBe('garden');
});

test('dig, plant, water, grow, pick, and still be there tomorrow', async ({ play }) => {
  await play.open({ can: 5 });
  await play.put(392, 734);
  for (const step of ['Dig', 'Plant', 'Water']) await play.job(step);
  await play.page.evaluate(() => { const { plots } = window.museum.life.s; for (const at in plots) if (plots[at].crop) Object.assign(plots[at], { stage: 3, wet: false, left: 0 }); });
  await expect(play.act).toContainText('Pick');
  await play.use();
  const { bag } = await play.save();
  expect(Object.values(bag).reduce((a, b) => a! + b!, 0)).toBeGreaterThan(15);
  await play.page.evaluate(() => window.museum.life.save());
  await play.page.reload();
  await play.ready();
  expect((await play.save()).bag).toEqual(bag);
});

test('buy and sell at the shop', async ({ play }) => {
  await play.open();
  await play.at('Shop');
  await play.use();
  await play.tab('Seeds');
  await play.dialog.getByRole('button', { name: 'Buy Carrot seeds', exact: true }).click();
  await expect.poll(async () => (await play.save()).bag['carrot-seed']).toBe(5);
  await play.tab('Sell');
  await play.dialog.getByRole('button', { name: 'Sell Carrot', exact: true }).click();
  expect((await play.save()).bag.carrot).toBe(2);
});

test('train frogs three at a time and unlock a crop', async ({ play }) => {
  await play.open({ coins: 1e7 });
  await play.panel('farm');
  await play.tab('Frogs');
  await play.tab('× 3');
  await play.dialog.getByRole('button', { name: /Digger frog/ }).click();
  expect((await play.save()).farm.crew.dig).toBe(3);
  await play.tab('Crops');
  await play.dialog.getByRole('button', { name: /Unlock Tomato/ }).click();
  expect((await play.save()).farm.crops.tomato).toBe(1);
});

for (const width of [320, 390, 768]) {
  test(`farm and shop fit a ${width}px screen`, async ({ play }) => {
    await play.page.setViewportSize({ width, height: 640 });
    await play.open({ coins: 5e8 });
    for (const [name, tabs] of [['farm', ['Crops', 'Frogs', 'Upgrades']], ['shop', ['Sell', 'Seeds', 'Upgrades']]] as const) {
      await play.panel(name);
      for (const tab of tabs) {
        await play.tab(tab);
        const past = await play.dialog.evaluate((dialog) => { const { right } = dialog.getBoundingClientRect(); return [...dialog.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().right > right).map((b) => b.textContent); });
        expect(past, `${name} ${tab}`).toEqual([]);
      }
    }
  });
}

test('a month away pays what the jar holds', async ({ play }) => {
  await play.open({ coins: 50, at: Date.now() - 30 * 864e5, farm: { plots: {}, lots: [0, 1, 2, 3], crew: { dig: 9, water: 9, plant: 9, pick: 9, sell: 9 }, seed: 'carrot', crate: {}, picked: 0, rank: 49, order: null, crops: { carrot: 5, tulip: 1, strawberry: 1 } } });
  const { coins } = await play.save();
  expect(coins).toBeGreaterThan(50);
  expect(coins).toBeLessThanOrEqual(2050);
});

test('land says how much gold is missing', async ({ play }) => {
  await play.open({ coins: 500 });
  await play.visit('farm');
  await play.at('Buy land, 2,000');
  await play.use();
  await expect(play.toast).toHaveText('1,500 more coins to go');
  await play.page.evaluate(() => { window.museum.life.s.coins = 2000; });
  await play.use();
  await expect.poll(async () => (await play.save()).farm.lots).toEqual([0, 1]);
});

test('nothing on the farm is locked, and a level pays gold and a bar', async ({ play }) => {
  await play.open({ coins: 100 });
  await play.panel('farm');
  for (const tab of ['Crops', 'Frogs', 'Upgrades']) {
    await play.tab(tab);
    await expect(play.dialog.getByRole('button', { name: 'Locked' })).toHaveCount(0);
  }
  await play.page.evaluate(() => window.museum.life.farm.count('carrot', 30));
  await expect(play.toast).toHaveText('+2,000 gold, +1 gold bar');
  expect((await play.save()).coins).toBe(2100);
});

test('the test link fills the purse', async ({ play }) => {
  await play.open();
  await play.page.evaluate(() => { location.hash = 'gajillion'; });
  await expect.poll(async () => (await play.save()).coins).toBe(999e12);
  expect((await play.save()).cards.bars).toBe(999);
});
