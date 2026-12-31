import { expect, test as base, type Page } from '@playwright/test';
import type { Life } from '../../src/museum/life.ts';

interface Spot { hit: [number, number, number, number]; label: string | (() => string); x: number; y: number; piece?: unknown; print?: boolean }
interface Museum { life: Life; game: { last: number; x: number; y: number; dir: string; place: string; path: [number, number][]; route(x: number, y: number): void; repose: { pose: unknown; night: unknown }; world: { cols: number; solid: Uint8Array; spots: Spot[]; doors: { to: string; land: [number, number] }[] }; places: Record<string, { start: [number, number] }>; hooks: { panel(name: string): void }; visit(place: string, x: number, y: number): void } }
declare global { interface Window { museum: Museum } }

const SAVE = {
  scale: 3, met: true, welcomed: true, day: 2, minute: 600, coins: 200, can: 0, held: 'hoe', plots: {}, picked: [], owned: [], done: ['look', 'gift', 'cafe'], lit: ['fire'], dress: 0, vase: false,
  bag: { hoe: 1, can: 1, 'carrot-seed': 4, 'strawberry-seed': 2, strawberry: 3, carrot: 3, tulip: 1, egg: 1, milk: 1 },
};

export class Play {
  constructor(readonly page: Page) {}

  async open(state: object = {}) {
    await this.page.addInitScript((save) => { if (!localStorage.getItem('ashleymc-home')) localStorage.setItem('ashleymc-home', save); }, JSON.stringify({ ...SAVE, at: Date.now(), ...state }));
    await this.page.goto('museum/');
    await this.ready();
  }
  async ready() {
    await this.page.waitForFunction(() => window.museum);
    await this.page.keyboard.press('Escape');
    await expect(this.page.locator('.loading')).toHaveCount(0, { timeout: 20_000 });
  }

  save() { return this.page.evaluate(() => structuredClone(window.museum.life.s)); }
  async put(x: number, y: number, dir = 'down') {
    await this.page.evaluate(([x, y, dir]) => { const { game } = window.museum; game.repose.pose = null; Object.assign(game, { path: [], x, y, dir }); }, [x, y, dir] as const);
  }
  async visit(place: string) {
    await this.page.evaluate((place) => { const { game } = window.museum; game.visit(place, ...game.places[place].start); }, place);
    await expect.poll(() => this.page.evaluate(() => window.museum.game.place)).toBe(place);
  }
  async at(label: string) {
    const spot = await this.page.evaluate((label) => {
      const found = window.museum.game.world.spots.find((s) => (typeof s.label === 'string' ? s.label : s.label()) === label);
      return found && [found.x, found.y];
    }, label);
    expect(spot, `a spot called ${label}`).toBeTruthy();
    await this.put(spot![0], spot![1], 'up');
    await expect(this.act).toContainText(label);
  }
  async use() { await this.act.dispatchEvent('click'); }
  async job(label: string) {
    await expect(this.act).toContainText(label);
    const plots = async () => JSON.stringify(Object.values((await this.save()).plots).map(({ crop, wet, stage }) => [crop, wet, stage]));
    const before = await plots();
    await expect(async () => {
      if ((await plots()) === before) await this.use();
      expect(await plots()).not.toBe(before);
    }).toPass({ intervals: [100] });
  }
  panel(name: string) { return this.page.evaluate((name) => window.museum.game.hooks.panel(name), name); }
  tab(name: string) { return this.dialog.locator('.tabs').getByRole('button', { name, exact: true }).click(); }

  get act() { return this.page.locator('.act'); }
  get toast() { return this.page.locator('.toast'); }
  get dialog() { return this.page.locator('dialog.panel'); }
}

export const test = base.extend<{ play: Play; clean: void }>({
  play: async ({ page }, use) => use(new Play(page)),
  clean: [async ({ page }, use) => {
    const wrong: string[] = [];
    page.on('pageerror', (error) => wrong.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') wrong.push(message.text()); });
    await use();
    expect(wrong, 'errors in the browser').toEqual([]);
  }, { auto: true }],
});
export { expect };
