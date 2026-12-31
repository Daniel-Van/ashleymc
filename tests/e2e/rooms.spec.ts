import { expect, test } from './play.ts';

test('the lotus, piano, tea, krama and fish rooms all do something', async ({ play }) => {
  await play.open();
  await play.visit('inside');
  for (const label of ['Make a wish', 'Play the piano', 'Feed the fish', 'Lie in the hammock', 'Sit for tea', 'Play the roneat']) {
    await play.at(label);
    await play.use();
    if (/hammock|tea/.test(label)) await expect.poll(() => play.page.evaluate(() => Boolean(window.museum.game.repose.pose))).toBe(true);
  }
});

test('visitor paintings stop at the three newest', async ({ play }) => {
  await play.open({ drawings: Array.from({ length: 9 }, (_, i) => ({ id: String(i), ink: String(i).repeat(768) })) });
  await play.visit('inside');
  await play.at('Look at visitor paintings');
  await play.use();
  await expect(play.dialog.locator('.wall li')).toHaveCount(3);
});

test('no two paintings hang close together in the house', async ({ play }) => {
  await play.open();
  await play.visit('inside');
  const spots = await play.page.evaluate(() => window.museum.game.world.spots.filter(({ piece }) => piece).map(({ x, y }) => [x, y]));
  for (const [i, [x, y]] of spots.entries()) for (const [ox, oy] of spots.slice(i + 1)) if (oy === y) expect(Math.abs(ox - x)).toBeGreaterThan(130);
});
