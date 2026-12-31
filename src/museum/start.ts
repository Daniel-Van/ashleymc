import { buildCafe } from './cafe';
import { buildDock } from './dock';
import { buildFarm } from './farmyard';
import { buildGallery } from './gallery';
import { Game, type Hooks } from './game';
import { buildGiftShop } from './giftshop';
import { buildHome } from './home';
import { CALM, loadPixels, type MuseumData } from './kit';
import { KEY, Life } from './life';
import { play } from './sound';
import { buildYard } from './yard';

const readData = (): MuseumData => JSON.parse(document.getElementById('museum-data')!.textContent!);

// The small window on the front page, where she wanders from painting to painting.
export async function startPreview(canvas: HTMLCanvasElement) {
  const data = readData();
  const life = new Life(false);
  const inside = buildHome(data, await loadPixels(data.pieces), life);
  const pictures = inside.spots.filter((s) => s.piece);
  const last = pictures[pictures.length - 1];
  if (last) inside.start = [last.x, last.y + 30];
  const game = new Game(canvas, inside, life, {}, 1.25);
  if (CALM.matches || !last) return game.render();

  let turn = pictures.length - 1;
  let rest = 0;
  let visible = false;
  setInterval(() => {
    if (!game.idle || !visible) return;
    if (rest++ < 5) return;
    rest = 0;
    turn = (turn + pictures.length - 1) % pictures.length;
    game.goTo(pictures[turn]);
  }, 500);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) game.start();
    else game.stop();
  }).observe(canvas);
}

export async function startMuseum(canvas: HTMLCanvasElement, hooks: Hooks, at: string | null, live = '') {
  const data = readData();
  const life = new Life();
  let got = 0;
  const pixels = await loadPixels(data.pieces, () => hooks.loaded?.(++got / (data.pieces.length + 1)));
  const inside = buildHome(data, pixels, life);
  const walker = { x: 0, y: 0 };
  const garden = buildYard(data, pixels, life, walker);
  const shop = buildGiftShop(data, pixels, life);
  const farm = buildFarm(life, walker);
  const gallery = buildGallery(data, pixels, life);
  const cafe = buildCafe(life, data, pixels);
  const { world: dock, spin } = buildDock(data, pixels, life, hooks);

  const wanted = inside.spots.find((s) => s.piece?.id === at);
  const game = new Game(canvas, wanted ? inside : garden, life, hooks, 1, wanted && [wanted.x, wanted.y]);
  Object.defineProperties(walker, { x: { get: () => game.x }, y: { get: () => game.y } });
  game.places = { garden, inside, shop, farm, cafe, dock, gallery };
  const greeting = !wanted && game.introduce();

  life.gave = (item, [x, y]) => { game.burst('heart', x, y, 8); game.burst('spark', x, y, 8); play('pick'); hooks.did?.(`gave_${item}`); };
  life.farm.worked = (role, cells) => game.place === 'farm' && role !== 'sell' && cells.slice(0, 4).forEach((cell) => game.puff(role, cell));

  const slept = life.idle;
  const begin = () => {
    if (live) game.join(live, !wanted && !greeting);
    game.start();
    if (slept > 5) game.catchUp(slept);
  };
  hooks.loaded?.(1);
  addEventListener('pagehide', () => life.save());
  addEventListener('storage', (e) => e.key === KEY && life.reload());
  addEventListener('pageshow', (e) => e.persisted && life.reload());

  const trips = () => [garden, gallery, farm, shop, dock, cafe, inside].flatMap((world) => world.zones.map(({ title, icon: art = 'frame', x, y, w, h }) => ({
    title, art, go: () => game.visit(world.name, x + w / 2, y + Math.min(h - 10, h * 0.62)),
  })));
  return { game, life, spin, begin, trips, greeting, pieces: data.pieces };
}
