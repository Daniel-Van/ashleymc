import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './play.ts';

test('every page opens, and every link leads somewhere @smoke', async ({ page, baseURL }) => {
  const base = baseURL!;
  const todo = [base];
  const seen = new Set(todo);
  while (todo.length) {
    const at = todo.pop()!;
    const answer = await page.request.get(at);
    expect(answer.status(), at).toBe(200);
    if (!answer.headers()['content-type'].includes('html')) continue;
    for (const [, href] of (await answer.text()).matchAll(/<a[^>]+href="([^"]+)"/g)) {
      const { href: next } = new URL(href.split('#')[0], at);
      if (next.startsWith(base) && !seen.has(next)) { seen.add(next); todo.push(next); }
    }
  }
  expect(seen.size).toBeGreaterThan(4);
});

for (const path of ['', 'work/', 'about/', 'privacy/', 'museum/']) {
  test(`${path || 'home'} is usable by everyone`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(violations.filter(({ impact }) => impact === 'serious' || impact === 'critical').map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('pictures load and are described', async ({ page }) => {
  await page.goto('work/');
  for (const image of await page.locator('main img').all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    expect(await image.getAttribute('alt')).not.toBeNull();
  }
});

test('the newest version is the one online @smoke', async ({ request }) => {
  test.skip(!process.env.LIVE_URL || !process.env.VERSION);
  await expect.poll(async () => (await (await request.get(`version.txt?${Date.now()}`)).text()).trim(), { timeout: 50_000, intervals: [3000] }).toBe(process.env.VERSION);
});
