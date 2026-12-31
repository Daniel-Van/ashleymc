import { expect, test } from './play.ts';

test('everything in town can be walked to from the front door', async ({ play }) => {
  await play.open();
  const missed = await play.page.evaluate(() => {
    const { game } = window.museum;
    const [x, y] = game.places.garden.start;
    const goals = [...game.world.doors.map(({ to, land }) => ({ name: to, x: land[0], y: land[1] })), ...game.world.spots.map((s) => ({ name: typeof s.label === 'string' ? s.label : s.label(), x: s.x, y: s.y }))];
    return goals.filter((goal) => {
      Object.assign(game, { x, y });
      game.route(goal.x, goal.y);
      const end = game.path.at(-1) ?? [x, y];
      game.path = [];
      return Math.hypot(end[0] - goal.x, end[1] - goal.y) > 12;
    }).map(({ name }) => name);
  });
  expect(missed).toEqual([]);
});

for (const place of ['inside', 'shop', 'cafe', 'farm', 'gallery']) {
  test(`walk through the ${place} door and back out`, async ({ play }) => {
    await play.open();
    const [x, y] = await play.page.evaluate((place) => window.museum.game.world.doors.find((d) => d.to === place)!.land, place);
    await play.put(x, y, 'up');
    await play.page.keyboard.down('ArrowUp');
    await expect.poll(() => play.page.evaluate(() => window.museum.game.place)).toBe(place);
    await play.page.keyboard.up('ArrowUp');
    await play.page.waitForTimeout(600);
    await play.page.keyboard.down('ArrowDown');
    await expect.poll(() => play.page.evaluate(() => window.museum.game.place), { timeout: 10_000 }).toBe('garden');
    await play.page.keyboard.up('ArrowDown');
    await expect.poll(() => play.page.evaluate(([x, y]) => Math.hypot(window.museum.game.x - x, window.museum.game.y - y), [x, y])).toBeLessThan(80);
  });
}
