import { expect, test } from './play.ts';

test('a beginner unwraps the welcome gift and picks a first field', async ({ play }) => {
  await play.page.addInitScript(() => { if (!localStorage.getItem('ashleymc-home')) localStorage.setItem('ashleymc-home', JSON.stringify({ scale: 3, met: true, day: 1, minute: 500, coins: 15, bag: { hoe: 1, can: 1 }, plots: {} })); });
  await play.page.goto('museum/');
  await expect(play.dialog).toBeVisible({ timeout: 20_000 });
  await expect(play.dialog.locator('.gift li')).toHaveCount(7);
  await play.dialog.getByRole('button', { name: 'Take it all' }).click();
  await expect(play.dialog).toBeHidden();
  expect((await play.save()).coins).toBeGreaterThanOrEqual(10_015);
  await play.visit('farm');
  await play.put(12 * 16 + 8, 25 * 16 + 10);
  await expect(play.act).toContainText('Pick');
  await play.use();
  await expect.poll(async () => (await play.save()).farm.picked).toBeGreaterThan(0);
  await play.page.reload();
  await play.page.waitForFunction(() => window.museum);
  await expect(play.page.locator('.loading')).toHaveCount(0, { timeout: 20_000 });
  await expect(play.dialog).toBeHidden();
});
