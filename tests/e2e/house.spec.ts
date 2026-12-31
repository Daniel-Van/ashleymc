import { expect, test } from './play.ts';

test.beforeEach(async ({ play }) => { await play.open(); await play.visit('inside'); });

test('looking at a painting pays once a day', async ({ play }) => {
  const [x, y] = await play.page.evaluate(() => { const spot = window.museum.game.world.spots.find((s) => s.piece)!; return [spot.x, spot.y]; });
  await play.put(x, y, 'up');
  await expect(play.act).toBeVisible();
  await play.use();
  await expect(play.page.locator('dialog.piece')).toBeVisible();
  await expect.poll(async () => (await play.save()).coins).toBeGreaterThan(200);
  expect((await play.save()).looked).toHaveLength(1);
});

test('twelve flushes clog the toilet', async ({ play }) => {
  await play.at('Flush');
  for (let i = 0; i < 12; i++) await play.use();
  await expect(play.act).toContainText('Unclog the toilet');
  expect((await play.save()).secrets).toContain('clog');
  for (let i = 0; i < 4; i++) await play.use();
  await expect(play.toast).toHaveText('Good as new');
});

test('leaving without washing is noticed', async ({ play }) => {
  await play.at('Flush');
  await play.use();
  const [x, y] = await play.page.evaluate(() => window.museum.game.places.inside.start);
  await play.put(x, y);
  await expect(play.toast).toHaveText('Disgusting.');
});

test('washing is noticed too', async ({ play }) => {
  await play.at('Flush');
  await play.use();
  await play.at('Wash your hands');
  await play.use();
  await expect(play.toast).toHaveText('Squeaky clean');
});

test('sleep brings the next day', async ({ play }) => {
  await play.page.evaluate(() => { window.museum.life.s.minute = 1210; });
  await play.at('Go to sleep');
  await play.use();
  await expect.poll(async () => (await play.save()).day, { timeout: 15_000 }).toBe(3);
  await expect.poll(() => play.page.evaluate(() => Boolean(window.museum.game.repose.night)), { timeout: 15_000 }).toBe(false);
});

test('take a bath and get out again', async ({ play }) => {
  await play.at('Take a bath');
  await play.use();
  await expect(play.act).toContainText('Get up');
  await play.use();
  await expect.poll(() => play.page.evaluate(() => Boolean(window.museum.game.repose.pose))).toBe(false);
});

for (const [side, dir] of [['left', 'right'], ['right', 'left'], ['foot', 'up']] as const) {
  test(`get into bed from the ${side} and out the same way`, async ({ play }) => {
    await play.page.evaluate(() => { window.museum.life.s.minute = 1210; });
    const [x, y] = await play.page.evaluate((side) => {
      const { world } = window.museum.game;
      const [hx, hy, w, h] = world.spots.find((s) => (typeof s.label === 'string' ? s.label : s.label()) === 'Go to sleep')!.hit;
      const free = (x: number, y: number) => !world.solid[Math.floor((y - 2) / 16) * world.cols + Math.floor(x / 16)];
      let [x, y] = side === 'foot' ? [hx + w / 2, hy + h / 2] : [hx + w / 2, hy + h * 0.6];
      while (!free(x, y)) { if (side === 'foot') y += 4; else x += side === 'left' ? -4 : 4; }
      return side === 'foot' ? [x, y + 4] : [x + (side === 'left' ? -4 : 4), y];
    }, side);
    await play.put(x, y, dir);
    await expect(play.act).toContainText('Go to sleep');
    await play.use();
    await expect.poll(async () => (await play.save()).day, { timeout: 15_000 }).toBe(3);
  });
}
