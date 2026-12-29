import { pixelText, px, sheet, textWidth } from './art';
import { LINE, blobs, drawCritter } from './critters';
import { GIFTS, RARE, PRINT_PRICE, STICKERS, STICKER_PRICE, giftById } from './gifts';
import { icon } from './items';
import { T, WALL, box, downDoor, drawRug, drawTiles, drawWall, drawWindow, frontDoor, hang, heart, plant, shadow, sign, type MuseumData, type Player, type World } from './kit';
import { short, type Life } from './life';
import { play } from './sound';

const COLS = 32;
const ROWS = 27;
const GAP = 30;
const tag = (n: number) => (!n ? 'FREE' : n >= 1e6 ? `${n / 1e6}M` : n >= 1000 ? `${n / 1000}K` : String(n));

interface Ware { art: string; name: string; price: number; has(): boolean; on?(): boolean; buy(): boolean; wear?(on: boolean): void }

export function buildGiftShop(data: MuseumData, pixels: Map<string, HTMLCanvasElement>, life: Life): World {
  const mid = (COLS * T) / 2;
  const top = WALL * T;
  const [base, ctx] = sheet(COLS * T, ROWS * T);
  const world: World = {
    name: 'shop', cols: COLS, rows: ROWS, solid: new Uint8Array(COLS * ROWS).fill(1), base, under: [], things: [], spots: [], over: [], glow: [], start: [mid, ROWS * T - 34],
    zones: [{ title: 'Gift shop', icon: 'ribbon', x: T, y: top, w: (COLS - 2) * T, h: (ROWS - WALL - 1) * T }], doors: [downDoor('garden', mid, ROWS)],
  };
  const fill = (value: number, x: number, y: number, w: number, h: number) => {
    for (let cy = Math.floor(y / T); cy < Math.ceil((y + h) / T); cy++) for (let cx = Math.floor(x / T); cx < Math.ceil((x + w) / T); cx++) world.solid[cy * COLS + cx] = value;
  };
  drawWall(ctx, 0, 0, COLS * T, 'lilac');
  drawTiles(ctx, 0, top, COLS * T, (ROWS - WALL) * T, '#fbeedd', '#f6dde0', '#e6c6c6');
  fill(0, T, top, (COLS - 2) * T, (ROWS - WALL - 1) * T);
  for (const x of [0, (COLS - 1) * T]) { px(ctx, LINE, x, 0, T, ROWS * T); px(ctx, '#f6dea9', x + 2, 0, T - 4, ROWS * T); px(ctx, '#d6b898', x + T - 5, 0, 3, ROWS * T); }
  drawRug(ctx, mid, 8.6 * T, 17 * T, 'lilac');

  const afford = (p: Player, price: number) => { if (life.s.coins >= price) return true; play('no'); p.tell(`${short(price - life.s.coins)} more coins to go`); return false; };
  const get = (p: Player, { name, price, buy, art }: Pick<Ware, 'name' | 'price' | 'buy' | 'art'>, x: number, y: number) => {
    if (!afford(p, price) || !buy()) return;
    play(price >= RARE ? 'jackpot' : 'secret');
    p.burst('spark', x, y, price >= RARE ? 40 : 14); p.burst('heart', x, y - 6, 5); p.pop(art, [x, y]); p.tell(`${name} is yours`);
  };

  const gift = (id: string): Ware => {
    const { name, price } = giftById.get(id)!;
    return { art: id, name, price: price!, has: () => life.has(id), on: () => life.on(id), buy: () => life.buyGift(id), wear: (on) => life.put(id, on) };
  };
  const slot = (...slots: string[]) => GIFTS.filter((g) => g.price !== undefined && slots.includes(g.slot)).map(({ id }) => gift(id));
  const stickers = STICKERS.map(({ id, name }): Ware => ({ art: `sticker-${id}`, name: `${name} sticker`, price: STICKER_PRICE, has: () => life.s.stickers.includes(id), buy: () => life.buySticker(id) }));

  const table = (cx: number, y: number, title: string, wares: Ware[], cloth: string, light: string) => {
    const w = wares.length * GAP + 10;
    const left = Math.round(cx - w / 2);
    const [image, c] = sheet(w, 44);
    px(c, LINE, 0, 1, w, 43); px(c, LINE, 1, 0, w - 2, 44); px(c, '#fff4d8', 1, 1, w - 2, 9); px(c, '#ecd3ac', 1, 9, w - 2, 2); px(c, cloth, 1, 12, w - 2, 31);
    for (let x = 1; x < w - 6; x += 8) { px(c, light, x, 12, 4, 2); px(c, light, x + 1, 14, 2, 1); }
    pixelText(c, title, w / 2, 33, '#fffdf4');
    const at = (i: number) => left + 5 + GAP * (i + 0.5);
    world.things.push({
      y,
      draw(out, t) {
        shadow(out, left, y, w);
        out.drawImage(image, left, y - 44);
        wares.forEach((ware, i) => {
          const x = Math.round(at(i));
          const mine = ware.has();
          blobs(out, [[x, y - 37, 9, 3, mine ? '#b6dd90' : light]]);
          const lift = Math.sin(t * 2 + i * 1.3) > 0.4 ? 1 : 0;
          out.drawImage(icon(ware.art), x - 8, y - 55 - lift);
          if (ware.price >= RARE && !mine) {
            out.fillStyle = 'rgb(255 255 255 / .22)'; out.fillRect(x - 11, y - 60, 22, 24); out.fillStyle = 'rgb(255 255 255 / .7)'; out.fillRect(x - 9, y - 58, 2, 14); out.fillRect(x - 11, y - 61, 22, 1); out.fillRect(x - 12, y - 60, 1, 24); out.fillRect(x + 11, y - 60, 1, 24);
            const k = Math.sin(t * 3 + i * 2); if (k > 0) { const s = Math.round(k * 3); px(out, '#fff1ab', x + 7 - s, y - 54, s * 2 + 1, 1); px(out, '#fff1ab', x + 7, y - 54 - s, 1, s * 2 + 1); }
          }
          const text = tag(ware.price);
          const tw = mine ? 13 : textWidth(text) + 6;
          px(out, LINE, x - tw / 2 - 1, y - 30, tw + 2, 13); px(out, mine ? '#6fae6b' : '#fffaf0', x - tw / 2, y - 29, tw, 11);
          if (mine) heart(out, '#fffaf0', x, y - 25); else pixelText(out, text, x, y - 27, '#7a1f45');
        });
      },
    });
    fill(1, left + 4, y - 2 * T, w - 8, 2 * T);
    wares.forEach((ware, i) => {
      const x = at(i);
      world.spots.push({
        x, y: y + 12, hit: [x - GAP / 2 + 3, y - 60, GAP - 6, 58], marker: [x, y - 62], reach: 17,
        label: () => (!ware.has() ? !ware.price ? `Take your free ${ware.name.toLowerCase()}` : `Buy ${ware.name.toLowerCase()}, ${short(ware.price)}` : !ware.wear ? `${ware.name} is yours` : `${ware.on!() ? 'Take off' : 'Wear'} ${ware.name.toLowerCase()}`),
        use(p) {
          if (!ware.has()) return get(p, ware, x, y - 46);
          if (ware.wear) { ware.wear(!ware.on!()); p.burst('spark', x, y - 46, 6); }
          play('soft');
        },
      });
    });
  };
  const [left, right] = [8 * T, 24 * T];
  table(mid, 15.5 * T, 'GIFT', slot('hand'), '#e8566d', '#ffc0cc');
  table(left, 13 * T, 'HAIR', slot('hair'), '#e0708d', '#f9b7c1');
  table(left, 18 * T, 'EARRINGS', slot('ears'), '#6f7fc4', '#b3c6f5');
  table(left, 23 * T, 'JEWELRY', slot('neck', 'wrist'), '#4f9a76', '#b1dc9d');
  table(right, 13 * T, 'MAGIC', slot('magic', 'back'), '#8f68b5', '#d9c2f0');
  table(right - 3.3 * T, 18 * T, 'FROGS', slot('frog'), '#4f9a76', '#b1dc9d');
  table(right + 3.3 * T, 18 * T, 'KEYCHAINS', slot('charm'), '#c98232', '#f7dc8f');
  table(right, 23 * T, 'STICKERS', stickers, '#e0708d', '#f9b7c1');

  const desk = 8.4 * T;
  const [counter, c] = sheet(108, 34);
  box(c, 0, 0, 108, 34, '#b48ad8'); px(c, '#fff4d8', 1, 1, 106, 8); px(c, '#ecd3ac', 1, 8, 106, 2);
  for (let x = 12; x < 104; x += 14) heart(c, '#f9d9ee', x, 21);
  box(c, 78, -4, 22, 12, '#f392a4'); px(c, '#fffaf0', 81, 1, 10, 4);
  sign(ctx, 'FRONT DESK', mid, 12);
  world.things.push(
    { y: desk - 8, draw: (out, t) => { drawCritter(out, 'duck', mid - 8, desk - 26, 'down', Math.sin(t * 2 + 1) > 0.75 ? -1 : 0, 0, (t + 1) % 3.9 < 0.13); } },
    { y: desk, draw(out) { shadow(out, mid - 54, desk, 108); out.drawImage(counter, mid - 54, desk - 34); out.drawImage(icon('ribbon'), mid - 44, desk - 45); out.drawImage(icon('sticker-star'), mid + 6, desk - 44, 14, 14); } },
  );
  fill(1, mid - 56, top, 112, desk - top - 4);
  for (const x of [mid - 26, mid + 26, mid]) world.spots.push({ x, y: desk + 16, hit: [mid - 54, desk - 62, 108, 64], label: 'Browse everything', marker: [mid - 8, desk - 66], reach: 26, use: (p) => p.panel('gifts') });

  const wall = [3.8 * T, 8.6 * T, 23.4 * T, 28.2 * T];
  data.pieces.filter(({ id }) => pixels.has(id)).slice(0, wall.length).forEach((piece, i) => {
    const [x, art] = [wall[i], pixels.get(piece.id)!];
    const hit = hang(ctx, art, x, 2);
    const mine = () => life.s.prints.includes(piece.id);
    world.under.push((out) => {
      const w = mine() ? 13 : textWidth(String(PRINT_PRICE)) + 6;
      px(out, LINE, x - w / 2 - 1, 68, w + 2, 13); px(out, mine() ? '#6fae6b' : '#fffaf0', x - w / 2, 69, w, 11);
      if (mine()) heart(out, '#fffaf0', x, 73); else pixelText(out, String(PRINT_PRICE), x, 71, '#7a1f45');
    });
    world.spots.push({
      x, y: top + 13, hit, marker: [x, hit[1] + 2], reach: 24, label: () => (mine() ? `Print of ${piece.title} is yours` : `Buy a print of ${piece.title}, ${PRINT_PRICE}`),
      use: (p) => (mine() ? play('soft') : get(p, { name: `Print of ${piece.title}`, price: PRINT_PRICE, buy: () => life.buyPrint(piece.id), art: 'frame' }, x, 40)),
    });
  });

  const glass = 11.5 * T;
  px(ctx, LINE, glass - 11, 18, 22, 58); px(ctx, '#f3dd90', glass - 10, 19, 20, 56); px(ctx, '#cfe9ee', glass - 8, 21, 16, 52); px(ctx, '#ffffff', glass - 6, 24, 3, 22); px(ctx, '#e6f6f7', glass + 1, 30, 3, 34);
  world.spots.push({ x: glass, y: top + 13, hit: [glass - 12, 16, 24, 62], label: 'Try things on', marker: [glass, 16], reach: 16, use: (p) => p.panel('wardrobe') });
  drawWindow(ctx, mid + 62, 16);
  for (const [x, y] of [[1.9, 26], [30.1, 26], [30.1, 9.6]]) { world.things.push(plant(x * T, y * T - 4, '#f392a4')); fill(1, x * T - 6, y * T - T, 12, T); }

  frontDoor(world, ctx, '#b48ad8', '#d9c2f0');
  fill(0, mid - 16, (ROWS - 1) * T, 32, T);
  return world;
}
