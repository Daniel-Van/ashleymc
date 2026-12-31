import { expect, test } from './play.ts';

for (const place of ['garden', 'inside', 'shop', 'cafe']) {
  test(`every painting in the ${place} can be walked up to`, async ({ play }) => {
    await play.open();
    if (place !== 'garden') await play.visit(place);
    const spots = await play.page.evaluate(() => {
      const { game } = window.museum;
      const [x, y] = [game.x, game.y];
      return game.world.spots.filter((s) => s.piece).map((s) => {
        game.route(s.x, s.y);
        const end = game.path.at(-1) ?? [x, y];
        game.path = [];
        return { x: s.x, y: s.y, label: (s.label as () => string)(), short: Math.hypot(end[0] - s.x, end[1] - s.y) };
      });
    });
    expect(spots.length).toBeGreaterThanOrEqual({ garden: 1, cafe: 4 }[place] ?? 12);
    for (const { x, y, label, short } of spots) {
      expect(short, label).toBeLessThan(10);
      await play.put(x, y, 'up');
      await expect(play.act).toContainText(label);
    }
  });
}

test('the café hangs different paintings the next day', async ({ play }) => {
  await play.open();
  await play.visit('cafe');
  const walls = () => play.page.evaluate(() => window.museum.game.world.spots.filter((s) => s.piece).map((s) => (s.label as () => string)()));
  const today = await walls();
  expect(new Set(today).size).toBe(4);
  await play.page.evaluate(() => { window.museum.life.s.day++; });
  expect(await walls()).not.toEqual(today);
});

test('buy a print while looking at it in the shop', async ({ play }) => {
  await play.open({ coins: 1e12 });
  await play.visit('shop');
  const label = await play.page.evaluate(() => (window.museum.game.world.spots.find((s) => s.print)!.label as () => string)());
  await play.at(label);
  await play.use();
  const buy = play.page.locator('.buy');
  await expect(buy).toHaveText(/^Buy a print, [\d.]+[KMB]$/);
  await expect(play.page.locator('.order')).toBeHidden();
  await expect(buy).toBeEnabled();
  const before = (await play.save()).coins;
  await buy.click({ timeout: 15_000 });
  await expect(buy).toHaveText('Print is yours');
  await expect(buy).toBeDisabled();
  const after = await play.save();
  expect(after.prints).toHaveLength(1);
  expect(before - after.coins).toBeGreaterThanOrEqual(20_000);
});

test('paintings at home are not for sale', async ({ play }) => {
  await play.open();
  await play.visit('inside');
  const label = await play.page.evaluate(() => (window.museum.game.world.spots.find((s) => s.piece)!.label as () => string)());
  await play.at(label);
  await play.use();
  await expect(play.page.locator('.back')).toBeVisible();
  await expect(play.page.locator('.buy')).toBeHidden();
});
