import { expect, test } from './play.ts';

for (const [from, to] of [[0, 'Silver'], [3, 'Diamond'], [6, 'Signed']] as const) {
  test(`winning a ${to} card from the wheel lets you leave`, async ({ play }) => {
    await play.open();
    const id = await play.page.evaluate(() => window.museum.life.pieces[0]);
    await play.page.evaluate(([id, from]) => { window.museum.life.s.cards.owned[`${id}/${from}`] = 3; }, [id, from] as const);
    await play.visit('dock');
    await play.at('Fuse three cards');
    await play.use();
    await play.page.evaluate(() => { const { random } = Math; let once = true; Math.random = () => { if (once) { once = false; return 0; } return random(); }; });
    await play.dialog.getByRole('button', { name: /^Spin/ }).click();
    const done = play.page.locator('dialog.crate .done');
    await expect(done).toBeVisible({ timeout: 30_000 });
    await expect(play.page.locator('dialog.crate .back')).toBeHidden();
    await done.click();
    await expect(play.page.locator('dialog.crate')).toBeHidden();
    expect((await play.save()).cards.owned[`${id}/${from + 1}`]).toBe(1);
  });
}

for (const wins of [true, false]) test(`fusing everything takes one spin and ${wins ? 'wins' : 'loses'} it all`, async ({ play }) => {
  await play.open();
  const ids = await play.page.evaluate(() => {
    const { life } = window.museum;
    life.s.cards.owned = Object.fromEntries(life.pieces.map((id, i) => [`${id}/${i % 7}`, 3 + (i % 2) * 3]));
    return life.pieces;
  });
  const sets = ids.reduce((sum, _, i) => sum + 1 + (i % 2), 0);
  await play.visit('dock');
  await play.at('Fuse three cards');
  await play.use();
  await play.page.evaluate((first) => { const { random } = Math; let once = true; Math.random = () => { if (once) { once = false; return first; } return random(); }; }, wins ? 0 : 0.9);
  await play.dialog.getByRole('button', { name: /^Fuse all/ }).click();
  if (wins) {
    const done = play.page.locator('dialog.crate .done');
    await expect(done).toBeVisible({ timeout: 30_000 });
    await expect(play.page.locator('dialog.crate .prize')).toHaveCount(Math.min(play.page.viewportSize()!.width < 832 ? 6 : 12, ids.length));
    await play.page.waitForTimeout(1500);
    for (const box of await play.page.locator('dialog.crate .prize').all()) await expect(box).toBeInViewport({ ratio: 1 });
    await done.click();
    await expect(play.page.locator('dialog.crate')).toBeHidden();
  } else await expect(play.page.getByText(`Lost ${sets * 2} cards`)).toBeVisible({ timeout: 30_000 });
  const { owned } = (await play.save()).cards;
  expect(Object.values(owned as Record<string, number>).reduce((a, b) => a + b, 0)).toBe(sets);
});
