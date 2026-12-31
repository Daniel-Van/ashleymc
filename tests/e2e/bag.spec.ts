import { expect, test } from './play.ts';

test('things can be thrown away, tools cannot', async ({ play }) => {
  await play.open();
  await play.page.evaluate(() => { const { life } = window.museum; life.s.bag = { hoe: 1, can: 1, carrot: 5, tulip: 2 }; life.touch(); });
  await play.page.locator('.bar .bag').click();
  await play.dialog.getByRole('button', { name: 'Throw away', exact: true }).click();
  await expect(play.dialog.locator('li')).toHaveCount(2);
  await play.dialog.getByRole('button', { name: 'One Carrot' }).click();
  await play.dialog.getByRole('button', { name: 'All Carrot', exact: true }).click();
  await expect(play.dialog.locator('li').first()).toContainText('Carrot × 4');
  await play.dialog.getByRole('button', { name: 'Sure? All Carrot' }).click();
  await expect(play.dialog.locator('li')).toHaveCount(1);
  expect((await play.save()).bag).toEqual({ hoe: 1, can: 1, tulip: 2 });
});
