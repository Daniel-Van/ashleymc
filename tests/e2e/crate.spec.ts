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
    await done.click();
    await expect(play.page.locator('dialog.crate')).toBeHidden();
    expect((await play.save()).cards.owned[`${id}/${from + 1}`]).toBe(1);
  });
}
