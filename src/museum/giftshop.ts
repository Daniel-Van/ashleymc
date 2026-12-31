import { pixelText, px, sheet, textWidth } from './art';
import { LINE, blob, blobs, drawCritter } from './critters';
import { GIFTS, RARE, PRINT_PRICE, STICKERS, STICKER_PRICE, giftById } from './gifts';
import { icon } from './items';
import {
  CALM, T, WALL, bench, box, downDoor, drawDoorway, drawFloor, drawLintel, drawOpening, drawRug, drawStrip, drawTiles, drawWall, frontDoor, heart, partition, plant, shadow, show, sign, sprite, stand, stool, upDoor,
  type MuseumData, type Player, type World,
} from './kit';
import { DRESSES, short, type Life } from './life';
import { play } from './sound';
import { balloon } from './wear';

// Rows where each floor's wall starts: the two back rooms, the hall with its middle rooms, then the front rooms.
const [BACK, MIDDLE, FRONT, ROWS] = [0, 11, 22, 36];
const COLS = 56;
const [LEFT, HALL, RIGHT] = [1, 17, 40];
const SIDE = 15;
const HALL_W = 22;
const GAP = 30;
const tag = (n: number) => (!n ? 'FREE' : n >= 1e6 ? `${n / 1e6}M` : n >= 1000 ? `${n / 1000}K` : String(n));

const FORTUNES = ['A frog is thinking about you', 'You will find a snack soon', 'Your next painting is a good one', 'Wear the ribbon', 'Somebody will water your strawberries', 'Today is a nap day'];

const COLUMN = sprite(22, 78, (c) => {
  px(c, LINE, 0, 0, 22, 9); px(c, '#fffaf4', 1, 1, 20, 7); px(c, '#efc04a', 1, 6, 20, 2);
  px(c, LINE, 3, 8, 16, 62); px(c, '#f7ecf5', 4, 8, 14, 61); px(c, '#ffffff', 6, 9, 3, 60); px(c, '#dccbe4', 11, 9, 2, 60); px(c, '#cbb5d8', 15, 9, 3, 60);
  px(c, LINE, 0, 68, 22, 10); px(c, '#fffaf4', 1, 69, 20, 8); px(c, '#efc04a', 1, 69, 20, 2); px(c, '#dccbe4', 1, 75, 20, 2);
});
const CLOSET = sprite(56, 68, (c) => {
  box(c, 0, 4, 56, 62, '#eac290'); px(c, LINE, 0, 0, 56, 8); px(c, '#f6dea9', 1, 1, 54, 6); heart(c, '#e58ca2', 28, 4);
  px(c, LINE, 5, 11, 46, 50); px(c, '#8a5a68', 6, 12, 44, 48); px(c, '#6f4557', 6, 12, 44, 5);
  px(c, '#efc04a', 6, 15, 44, 2);
  DRESSES.slice(0, 6).forEach(({ main, shade }, i) => {
    const x = 10 + i * 7;
    px(c, '#fffaf0', x, 14, 1, 4);
    px(c, LINE, x - 3, 18, 7, 1);
    for (let y = 0; y < 26; y++) { const w = y < 9 ? 2 : 3; px(c, LINE, x - w - 1, 19 + y, w * 2 + 3, 1); px(c, y > 22 ? shade : main, x - w, 19 + y, w * 2 + 1, 1); }
    px(c, shade, x - 2, 27, 5, 1);
  });
  px(c, '#c48f63', 6, 53, 44, 7); px(c, LINE, 6, 52, 44, 1);
  for (const [x, color] of [[10, '#e8566d'], [24, '#8d9cd6'], [38, '#efd069']] as const) { px(c, LINE, x, 54, 8, 6); px(c, color, x + 1, 55, 6, 4); px(c, '#fffaf0', x + 1, 55, 6, 1); }
  px(c, LINE, 3, 65, 7, 3); px(c, LINE, 46, 65, 7, 3);
});
const CHANDELIER = sprite(58, 34, (c) => {
  px(c, LINE, 28, 0, 3, 12); px(c, '#efc04a', 29, 0, 1, 12);
  blobs(c, [[29, 14, 5, 3, '#efc04a']]);
  for (let i = -24; i <= 24; i++) { const y = 21 - Math.round((i / 24) ** 2 * 5); px(c, LINE, 29 + i, y - 1, 1, 5); px(c, '#efc04a', 29 + i, y, 1, 3); px(c, '#fff1ab', 29 + i, y, 1, 1); }
  for (const x of [5, 17, 29, 41, 53]) { const y = 15 - Math.round(((x - 29) / 24) ** 2 * 5); px(c, LINE, x - 2, y - 3, 5, 8); px(c, '#fffaf4', x - 1, y - 2, 3, 6); }
  for (const [x, y] of [[11, 24], [23, 27], [35, 27], [47, 24]]) { px(c, LINE, x - 1, y - 1, 4, 7); px(c, '#cfe9ee', x, y, 2, 5); px(c, '#ffffff', x, y, 1, 2); }
});
const BASKET = sprite(30, 22, (c) => {
  for (let i = 0; i < 20; i++) px(c, LINE, 5 + i, 7 - Math.round(Math.sin((i / 19) * Math.PI) * 6), 2, 2);
  box(c, 0, 7, 30, 15, '#dba878'); for (let y = 9; y < 20; y += 4) for (let x = 2 + (y % 8 ? 0 : 3); x < 27; x += 6) px(c, '#b98256', x, y, 4, 2);
  px(c, '#f6dea9', 1, 8, 28, 2);
});
const BALL = sprite(30, 46, (c) => {
  px(c, LINE, 4, 26, 22, 20); px(c, '#6b5fb0', 5, 27, 20, 18); px(c, '#8f84d0', 5, 27, 20, 3); for (const [x, y] of [[9, 34], [19, 37], [13, 41]]) { px(c, '#efd069', x - 1, y, 3, 1); px(c, '#efd069', x, y - 1, 1, 3); }
  px(c, LINE, 7, 22, 16, 5); px(c, '#efc04a', 8, 23, 14, 3);
  blobs(c, [[15, 12, 10, 10, '#b9a6ec']]); blob(c, 15, 14, 7, 6, '#d9c2f0'); px(c, '#ffffff', 10, 6, 3, 5); px(c, '#ffffff', 13, 4, 3, 2);
});

const CRYSTALS = sprite(44, 44, (c) => {
  for (const [x, top, w, main, light] of [[8, 18, 9, '#8acad2', '#e2f5f5'], [29, 14, 10, '#f3a9c4', '#fbd9e4'], [17, 2, 13, '#b48ad8', '#e6d5f6']] as const) {
    for (let y = top; y < 43; y++) { const wide = Math.min(w, (y - top) * 1.2 + 1); px(c, LINE, x + w / 2 - wide / 2 - 1, y, wide + 2, 1); if (y > top && y < 42) { px(c, main, x + w / 2 - wide / 2, y, wide, 1); px(c, light, x + w / 2 - wide / 2, y, wide * 0.35, 1); } }
  }
});

interface Ware { art: string; name: string; price: number; has(): boolean; on?(): boolean; buy(): boolean; wear?(on: boolean): void }

export function buildGiftShop(data: MuseumData, pixels: Map<string, HTMLCanvasElement>, life: Life): World {
  const mid = (COLS * T) / 2;
  const edge = (ROWS - 1) * T;
  const [base, ctx] = sheet(COLS * T, ROWS * T);
  const world: World = {
    name: 'shop', cols: COLS, rows: ROWS, solid: new Uint8Array(COLS * ROWS).fill(1), base, under: [], things: [], spots: [], over: [], glow: [], start: [mid, ROWS * T - 34],
    zones: [], doors: [downDoor('garden', mid, ROWS), upDoor('dock', mid - 80, (MIDDLE + WALL) * T)],
  };
  const fill = (value: number, x: number, y: number, w: number, h: number) => {
    for (let cy = Math.floor(y / T); cy < Math.ceil((y + h) / T); cy++) for (let cx = Math.floor(x / T); cx < Math.ceil((x + w) / T); cx++) world.solid[cy * COLS + cx] = value;
  };
  const room = (title: string, art: string, cx: number, top: number, wide: number, bottom: number, wall: string, floor: [string, string, string] | null) => {
    const [x, wallTop, w] = [cx * T, top * T, wide * T];
    const y = wallTop + WALL * T;
    const h = bottom * T - y;
    drawWall(ctx, x, wallTop, w, wall);
    if (floor) drawTiles(ctx, x, y, w, h, ...floor); else drawFloor(ctx, x, y, w, h, cx + top);
    fill(0, x, y, w, h);
    world.zones.push({ title, icon: art, x, y, w, h });
    return { x, y, w, h, wallTop, cx: x + w / 2 };
  };
  const hall = room('Gift shop', 'ribbon', HALL, MIDDLE, HALL_W, ROWS - 1, 'lilac', ['#fff6ea', '#f3dfe9', '#e6cddc']);
  const hair = room('Hair', 'bluebow', LEFT, MIDDLE, SIDE, FRONT, 'pink', null);
  const jewels = room('Jewelry', 'pearls', LEFT, FRONT, SIDE, ROWS - 1, 'indigo', ['#dfe3f7', '#cfd5f0', '#b9c0e2']);
  const frogs = room('Frogs', 'frogcrown', RIGHT, MIDDLE, SIDE, FRONT, 'green', ['#e3f0d3', '#d3e6c3', '#bdd4ad']);
  const stickers = room('Stickers', 'sticker-star', RIGHT, FRONT, SIDE, ROWS - 1, 'butter', null);
  const gallery = room('Prints', 'frame', LEFT, BACK, 30, MIDDLE, 'stone', null);
  const magic = room('Magic', 'stardust', 32, BACK, 23, MIDDLE, 'indigo', ['#6a69a6', '#625f9c', '#524f88']);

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
  const papers = STICKERS.map(({ id, name }): Ware => ({ art: `sticker-${id}`, name: `${name} sticker`, price: STICKER_PRICE, has: () => life.s.stickers.includes(id), buy: () => life.buySticker(id) }));

  const sell = (ware: Ware, x: number, y: number) => {
    world.spots.push({
      x, y: y + 12, hit: [x - GAP / 2 + 3, y - 60, GAP - 6, 58], marker: [x, y - 62], reach: 17,
      label: () => (!ware.has() ? !ware.price ? `Take your free ${ware.name.toLowerCase()}` : `Buy ${ware.name.toLowerCase()}, ${short(ware.price)}` : !ware.wear ? `${ware.name} is yours` : `${ware.on!() ? 'Take off' : 'Wear'} ${ware.name.toLowerCase()}`),
      use(p) {
        if (!ware.has()) return get(p, ware, x, y - 46);
        if (ware.wear) { ware.wear(!ware.on!()); p.burst('spark', x, y - 46, 6); }
        play('soft');
      },
    });
  };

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
    wares.forEach((ware, i) => sell(ware, at(i), y));
  };

  const priceTag = (out: CanvasRenderingContext2D, text: string, x: number, y: number, mine: boolean) => {
    const w = mine ? 13 : textWidth(text) + 6;
    px(out, LINE, x - w / 2 - 1, y, w + 2, 13); px(out, mine ? '#6fae6b' : '#fffaf0', x - w / 2, y + 1, w, 11);
    if (mine) heart(out, '#fffaf0', x, y + 5); else pixelText(out, text, x, y + 3, '#7a1f45');
  };
  const closet = (x: number, y: number, hit: [number, number, number, number], label: string) =>
    world.spots.push({ x, y, hit, label, marker: [x, hit[1] - 4], reach: 20, use: (p) => { play('door'); p.panel('wardrobe'); } });
  const mirror = (x: number, y: number, w: number, h: number, floor: number) => {
    blob(ctx, x, y, w + 2, h + 2, LINE); blob(ctx, x, y, w + 1, h + 1, '#efc04a'); blob(ctx, x, y, w - 1, h - 1, '#cfe9ee');
    for (let i = 0; i < h; i++) px(ctx, '#f2fbfb', x - w / 2 + (h - i) * 0.4, y - h / 2 + i, 3, 1);
    heart(ctx, '#e8566d', x, y - h - 2);
    closet(x, floor + 13, [x - w - 3, y - h - 4, w * 2 + 6, h * 2 + 8], 'Try things on');
  };
  const sit = (x: number, y: number, color: string) => {
    world.things.push(bench(x - 24, y, color));
    fill(1, x - 22, y - 12, 44, 10);
    world.spots.push({ x, y: y + 12, hit: [x - 24, y - 16, 48, 18], label: 'Sit on the bench', marker: [x, y - 34], use(p) { p.rest({ x, y: y - 3, z: y + 1, dir: 'down', cut: 36, off: [x, y + 12] }); play('soft'); } });
  };
  const pot = (x: number, y: number, color: string) => { world.things.push(plant(x, y, color)); fill(1, x - 6, y - 12, 12, 10); };

  const display = (x: number, top: number, i: number, y?: number, easel = false) => show(world, data.pieces, pixels, life, {
    x, top, y, easel, print: true, high: 48, wide: easel ? 52 : 58, pick: () => i,
    extra: (out, { id }) => priceTag(out, String(PRINT_PRICE), x, top + 68, life.s.prints.includes(id)),
  });
  const accent = (x: number, top: number, i: number, wide = 72) => show(world, data.pieces, pixels, life, { x, top, wide, print: true, pick: () => -1 - i });

  // Hall
  drawRug(ctx, mid, hall.y + 58, edge - hall.y - 58, 'lilac');
  const round = hall.y + 232;
  for (const [r, color] of [[66, '#efc04a'], [64, '#f392a4'], [57, '#fbd0d6'], [54, '#f392a4'], [34, '#fbd0d6']] as const) blob(ctx, mid, round, r, Math.round(r * 0.55), color);
  for (let i = 0; i < 12; i++) heart(ctx, '#fffaf0', Math.round(mid + Math.cos((i / 12) * Math.PI * 2) * 44), Math.round(round + Math.sin((i / 12) * Math.PI * 2) * 24) - 2);
  ctx.drawImage(icon('ribbon'), mid - 25, round - 25, 51, 51);

  const desk = hall.y + 54;
  const [counter, c] = sheet(108, 34);
  box(c, 0, 0, 108, 34, '#b48ad8'); px(c, '#fff4d8', 1, 1, 106, 8); px(c, '#ecd3ac', 1, 8, 106, 2);
  for (let x = 12; x < 104; x += 14) heart(c, '#f9d9ee', x, 21);
  px(c, '#efc04a', 1, 30, 106, 2);
  box(c, 78, -4, 22, 12, '#f392a4'); px(c, '#fffaf0', 81, 1, 10, 4);
  sign(ctx, 'FRONT DESK', mid, hall.wallTop + 40);
  world.things.push(
    { y: desk - 8, draw: (out, t) => { drawCritter(out, 'duck', mid - 8, desk - 26, 'down', Math.sin(t * 2 + 1) > 0.75 ? -1 : 0, 0, (t + 1) % 3.9 < 0.13); } },
    { y: desk, draw(out) { shadow(out, mid - 54, desk, 108); out.drawImage(counter, mid - 54, desk - 34); out.drawImage(icon('ribbon'), mid - 44, desk - 45); out.drawImage(icon('sticker-star'), mid + 6, desk - 44, 14, 14); } },
  );
  fill(1, mid - 56, hall.y, 112, desk - hall.y - 4);
  for (const x of [mid - 26, mid + 26, mid]) world.spots.push({ x, y: desk + 16, hit: [mid - 54, desk - 62, 108, 64], label: 'Browse everything', marker: [mid - 8, desk - 66], reach: 26, use: (p) => p.panel('gifts') });

  const rail = mid + 88;
  sign(ctx, 'CLOSET', rail, hall.wallTop + 11);
  world.things.push(stand(rail, hall.y + T, CLOSET));
  fill(1, rail - 26, hall.y, 52, T);
  closet(rail, hall.y + 28, [rail - 28, hall.y - 52, 56, 68], 'Open your closet');
  const gate = world.doors[1];
  const [gx, gy] = [gate.x, gate.y];
  box(ctx, gx - 23, gy - 54, 46, 54, '#f6dea9'); px(ctx, LINE, gx - 18, gy - 49, 36, 49); px(ctx, '#ffd98a', gx - 17, gy - 48, 34, 48); px(ctx, '#f3b45f', gx - 17, gy - 12, 34, 12);
  sign(ctx, 'CRATES', gx, gy - 71, '#ffd95a');
  fill(0, gx - 16, gy - T, 32, T);
  world.things.push({
    y: 0,
    draw(out, t) {
      const leaf = Math.round(17 - gate.open * 13);
      for (const x of [gx - 17, gx + 17 - leaf]) { px(out, LINE, x, gy - 48, leaf, 48); px(out, '#d9a066', x + 1, gy - 47, leaf - 2, 47); if (leaf > 6) { px(out, '#ecbf88', x + 1, gy - 47, leaf - 2, 2); px(out, '#a87245', x + 1, gy - 25, leaf - 2, 2); px(out, '#a87245', x + 1, gy - 5, leaf - 2, 2); } }
      if (leaf > 12) { px(out, '#efc04a', gx - 5, gy - 24, 3, 4); px(out, '#efc04a', gx + 2, gy - 24, 3, 4); }
      for (let i = 0; i < 6; i++) px(out, CALM.matches || Math.sin(t * 3 + i * 2) > 0 ? '#fff6c9' : '#efa94c', gx - 20 + i * 8, gy - 53, 2, 2);
    },
  });
  world.glow.push({ x: gx, y: gy - 24, r: 60, on: () => true });

  for (const x of [mid, mid - 138, mid + 138]) {
    if (x === mid) world.under.push((out, t) => {
      out.drawImage(CHANDELIER, x - 29, hall.wallTop + 4);
      if (CALM.matches) return;
      for (let i = 0; i < 5; i++) { const at = -24 + i * 12; const up = hall.wallTop + 16 - Math.round((at / 24) ** 2 * 5) - 1; px(out, '#ffd95a', x + at, up - (Math.sin(t * 7 + i * 2) > 0 ? 3 : 2), 1, 3); px(out, '#fff6c9', x + at, up - 1, 1, 1); }
    });
    world.glow.push({ x, y: hall.wallTop + 20, r: 80, on: () => true });
  }
  const wing = (left: number, first: number) => {
    const [w, foot] = [136, FRONT * T + WALL * T];
    partition(world, left, foot, w, WALL * T, 'stone');
    [34, 102].forEach((at, i) => display(left + at, foot - WALL * T, first + i, foot));
    const end = left < mid ? left + w + 6 : left - 6;
    world.things.push(stand(end, foot + 2, COLUMN));
    fill(1, end - 8, foot - 4 * T, 16, 4 * T);
  };
  wing(hall.x, 0); wing(hall.x + hall.w - 136, 2);
  for (const [x, i] of [[hall.x + 34, 4], [hall.x + hall.w - 34, 5]]) { display(x, edge - 92, i, edge - 14, true); fill(1, x - 14, edge - 28, 28, 12); }

  const cart = [mid - 62, edge - 34];
  const free = gift('balloon');
  world.things.push({
    y: cart[1],
    draw(out, t) {
      const [x, y] = cart;
      shadow(out, x - 15, y, 30);
      const sway = CALM.matches ? 0 : Math.round(Math.sin(t * 1.4) * 1.5);
      for (const [dx, up] of [[-13, 40], [13, 41], [-6, 52], [7, 53], [0, 38]]) {
        for (let i = 0; i <= 12; i++) px(out, '#fffaf0', x + ((dx + sway) * i) / 12, y - 16 - ((up - 22) * i) / 12, 1, 2);
        balloon(out, x + dx + sway, y - up);
      }
      out.drawImage(BASKET, x - 15, y - 22);
      priceTag(out, 'FREE', x, y - 11, free.has());
    },
  });
  fill(1, cart[0] - 12, cart[1] - 14, 24, 12);
  sell(free, cart[0], cart[1]);

  // Hair
  accent(hair.x + 119, hair.wallTop, 0);
  mirror(hair.x + 50, hair.wallTop + 40, 15, 18, hair.y); mirror(hair.x + 188, hair.wallTop + 40, 15, 18, hair.y);
  table(hair.x + 66, hair.y + 64, 'BOWS', ['ribbon', 'bluebow', 'daisy'].map(gift), '#e0708d', '#f9b7c1');
  table(hair.x + 178, hair.y + 64, 'CROWNS', ['halo', 'crown'].map(gift), '#c98232', '#f7dc8f');

  // Jewelry
  accent(jewels.cx, jewels.wallTop, 1);
  for (const x of [38, 202]) {
    const [cx, y] = [jewels.x + x, jewels.wallTop + 20];
    box(ctx, cx - 20, y, 40, 44, '#4b4a80'); px(ctx, '#efc04a', cx - 19, y + 1, 38, 2); px(ctx, '#64639f', cx - 16, y + 6, 32, 34);
    ctx.drawImage(icon(x === 38 ? 'beads' : 'bangle'), cx - 13, y + 10, 26, 26);
  }
  table(jewels.cx, jewels.y + 48, 'EARRINGS', slot('ears'), '#6f7fc4', '#b3c6f5');
  table(jewels.cx - 60, jewels.y + 112, 'NECKLACES', slot('neck'), '#4f9a76', '#b1dc9d');
  table(jewels.cx + 60, jewels.y + 112, 'BRACELETS', slot('wrist'), '#e0708d', '#f9b7c1');

  // Frogs
  accent(frogs.x + 50, frogs.wallTop, 2);
  for (const [y, from] of [[34, 0], [66, 1]] as const) {
    px(ctx, LINE, frogs.x + 100, frogs.wallTop + y, 132, 6); px(ctx, '#c48f63', frogs.x + 101, frogs.wallTop + y + 1, 130, 4); px(ctx, '#dba878', frogs.x + 101, frogs.wallTop + y + 1, 130, 1);
    for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(frogs.x + 118 + i * 31, frogs.wallTop + y + 1); drawCritter(ctx, (i + from) % 4 === 3 ? 'duck' : 'frog', 0, 0, 'down', 0, 0, (i + from) % 3 === 0); ctx.restore(); }
  }
  table(frogs.x + 62, frogs.y + 64, 'FROGS', slot('frog'), '#4f9a76', '#b1dc9d');
  table(frogs.x + 178, frogs.y + 64, 'KEYCHAINS', slot('charm'), '#c98232', '#f7dc8f');
  for (const [x, beat] of [[120, 0], [20, 1.7], [222, 3.1]]) world.things.push({
    y: frogs.y + 92,
    draw(out, t) { const k = (t * 0.9 + beat) % 3; const up = !CALM.matches && k < 0.5 ? Math.round(Math.sin((k / 0.5) * Math.PI) * 9) : 0; drawCritter(out, 'frog', frogs.x + x, frogs.y + 92, 'down', up ? 1 : 0, up, (t + beat) % 3.4 < 0.13); },
  });

  // Stickers
  STICKERS.forEach(({ id }, i) => { ctx.save(); ctx.translate(stickers.x + [18, 42, 66, 174, 198, 222][i % 6], stickers.wallTop + 34 + (i % 2) * 12); ctx.rotate((i % 2 ? 1 : -1) * 0.12); ctx.drawImage(icon(`sticker-${id}`), -12, -12, 25, 25); ctx.restore(); });
  accent(stickers.cx, stickers.wallTop, 3);
  table(stickers.cx, stickers.y + 60, 'STICKERS', papers, '#e0708d', '#f9b7c1');
  blob(ctx, stickers.cx, stickers.y + 104, 76, 17, '#8dbc8e'); blob(ctx, stickers.cx, stickers.y + 104, 72, 14, '#b2d7a7');
  world.things.push(stool(stickers.cx - 40, stickers.y + 110), stool(stickers.cx + 40, stickers.y + 110)); fill(1, stickers.cx - 46, stickers.y + 98, 12, 10); fill(1, stickers.cx + 34, stickers.y + 98, 12, 10);
  pot(stickers.x + 14, stickers.y + stickers.h - 6, '#8d9cd6'); pot(stickers.x + stickers.w - 14, stickers.y + stickers.h - 6, '#8d9cd6');

  // Prints
  const across = 6;
  for (let i = 0; i < across; i++) display(gallery.x + (gallery.w * (i + 0.5)) / across, gallery.wallTop, 6 + i);
  for (const x of [120, 240, 360]) sit(gallery.x + x, gallery.y + 60, x === 240 ? '#8d9cd6' : '#f392a4');
  pot(gallery.x + 14, gallery.y + gallery.h - 6, '#efc269'); pot(gallery.x + gallery.w - 14, gallery.y + gallery.h - 6, '#efc269');

  // Magic
  const moon = magic.x + 300;
  blob(ctx, moon, magic.wallTop + 36, 17, 17, '#fff1ab'); blob(ctx, moon + 8, magic.wallTop + 31, 14, 14, '#7a80be');
  const stars = Array.from({ length: 26 }, (_, i): [number, number] => [magic.x + 12 + ((i * 73) % (magic.w - 24)), magic.wallTop + 14 + ((i * 29) % 46)]);
  world.under.push((out, t) => stars.forEach(([x, y], i) => { const s = CALM.matches ? 1 : Math.round(1 + Math.sin(t * 2 + i * 1.7)); px(out, '#fff1ab', x - s, y, s * 2 + 1, 1); px(out, '#fff1ab', x, y - s, 1, s * 2 + 1); }));
  accent(magic.x + 104, magic.wallTop, 4); accent(magic.x + 226, magic.wallTop, 5);
  const spell = magic.x + magic.w / 2;
  for (const [r, color] of [[84, '#efc04a'], [82, '#6b5fb0'], [70, '#efc04a'], [69, '#7d72c2']] as const) blob(ctx, spell, magic.y + 66, r, Math.round(r * 0.36), color);
  table(spell, magic.y + 62, 'MAGIC', slot('magic', 'back'), '#8f68b5', '#d9c2f0');
  const orb = magic.x + 318;
  world.things.push(stand(orb, magic.y + 50, BALL)); fill(1, orb - 12, magic.y + 34, 24, 14);
  world.glow.push({ x: orb, y: magic.y + 16, r: 50, on: () => true }, { x: spell, y: magic.y + 10, r: 70, on: () => true });
  world.spots.push({ x: orb, y: magic.y + 62, hit: [orb - 15, magic.y + 4, 30, 48], label: 'Ask the crystal ball', marker: [orb, magic.y], reach: 20, use(p) { p.burst('spark', orb, magic.y + 14, 12); p.tell(FORTUNES[Math.floor(Math.random() * FORTUNES.length)]); play('secret'); } });
  world.things.push(stand(magic.x + 50, magic.y + 52, CRYSTALS)); fill(1, magic.x + 32, magic.y + 38, 36, 12);
  world.glow.push({ x: magic.x + 50, y: magic.y + 30, r: 46, on: () => true });
  pot(magic.x + 14, magic.y + magic.h - 6, '#b48ad8'); pot(magic.x + magic.w - 14, magic.y + magic.h - 6, '#b48ad8');

  for (const [x, wall, text] of [[hall.x + 16, 'lilac', 'PRINTS'], [hall.x + hall.w - 48, 'lilac', 'MAGIC']] as const) {
    drawDoorway(ctx, x, hall.wallTop);
    fill(0, x, hall.wallTop, 32, WALL * T);
    world.over.push((out) => drawLintel(out, x, hall.wallTop, wall, text));
  }
  drawStrip(ctx, 0, 0, ROWS * T); drawStrip(ctx, COLS - 1, 0, ROWS * T); drawStrip(ctx, 31, 0, MIDDLE * T);
  for (const [cx, top, bottom, text] of [[HALL - 1, MIDDLE, FRONT, 'HAIR'], [RIGHT - 1, MIDDLE, FRONT, 'FROGS'], [HALL - 1, FRONT, ROWS - 1, 'JEWELRY'], [RIGHT - 1, FRONT, ROWS - 1, 'STICKERS']] as const) {
    drawOpening(ctx, cx, top, bottom);
    fill(0, cx * T, (top + WALL) * T, T, 3 * T);
    world.over.push((out) => sign(out, text, cx * T + 8, (top + WALL) * T - (top === FRONT ? 90 : 50)));
  }

  frontDoor(world, ctx, '#b48ad8', '#d9c2f0');
  fill(0, mid - 16, edge, 32, T);
  return world;
}
