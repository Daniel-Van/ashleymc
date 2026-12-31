import { expect, test } from './play.ts';

const first = (play: { page: import('@playwright/test').Page }) => play.page.evaluate(() => { const { life } = window.museum; return { id: life.pieces[0], label: (window.museum.game.world.spots.filter((s) => s.piece)[0].label as () => string)() }; });

test('buy a print in the gallery, make it grander and get paid for it', async ({ play }) => {
  await play.open({ coins: 1e6 });
  await play.visit('gallery');
  const { id, label } = await first(play);
  await play.at(label);
  await play.use();
  const buy = play.page.locator('.buy');
  await expect(buy).toHaveText('Buy a print, 20K');
  await buy.click({ timeout: 15_000 });
  await expect(play.page.locator('dialog.piece')).toBeHidden();
  expect((await play.save()).prints).toEqual([id]);
  await play.at((await first(play)).label);
  await play.use();
  await expect(buy).toHaveText('Make it grander, 10K');
  await buy.click({ timeout: 15_000 });
  await expect.poll(async () => (await play.save()).grades[id]).toBe(2);
  const { coins } = await play.save();
  await play.page.evaluate(() => window.museum.life.collect(600));
  expect((await play.save()).coins).toBeGreaterThan(coins);
});

test('prints that cost too much stay on the wall', async ({ play }) => {
  await play.open({ coins: 100 });
  await play.visit('gallery');
  await play.at((await first(play)).label);
  await play.use();
  await play.page.locator('.buy').click({ timeout: 15_000 });
  await expect(play.page.locator('.buy')).toHaveText(/more coins to go$/);
  expect((await play.save()).prints).toEqual([]);
});

test('the print book lists every painting and buys from the list', async ({ play }) => {
  await play.open({ coins: 1e6 });
  await play.visit('gallery');
  await play.at('Open the print book');
  await play.use();
  const pieces = await play.page.evaluate(() => window.museum.life.pieces.length);
  await expect(play.dialog.getByRole('button', { name: /^Buy / })).toHaveCount(pieces);
  await play.dialog.getByRole('button', { name: /^Buy / }).first().click();
  expect((await play.save()).prints).toHaveLength(1);
  await expect(play.dialog.getByRole('button', { name: /^Upgrade / })).toHaveCount(1);
});

test('a second tab is not paid again for time already earned', async ({ play }) => {
  await play.open({ coins: 1e6 });
  const paid = await play.page.evaluate(() => {
    const { life, game } = window.museum;
    life.buyPrint(life.pieces[0]);
    const { coins } = life.s;
    game.last -= 3_600_000;
    return new Promise<number>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(life.s.coins - coins))));
  });
  expect(paid).toBeLessThan(5);
});
