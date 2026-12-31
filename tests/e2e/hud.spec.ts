import { expect, test } from './play.ts';

test('gold and gold bars both fit on the screen', async ({ play }) => {
  await play.open({ minute: 770, coins: 999_900 });
  await play.page.evaluate(() => { const { life } = window.museum; life.s.cards.bars = 128; life.touch(); });
  const widths = play.page.viewportSize()!.width < 500 ? [320, 360, 390, 430] : [1280];
  for (const width of widths) {
    await play.page.setViewportSize({ width, height: 700 });
    await expect(play.page.locator('.day .bars')).toHaveText('128');
    for (const part of ['.day .coins', '.day .bars', '.day span']) {
      const { x, width: w } = (await play.page.locator(part).boundingBox())!;
      expect(x + w, `${part} at ${width}`).toBeLessThan(width - 8);
    }
  }
});
