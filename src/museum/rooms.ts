import { px, type Ctx } from './art';
import { LINE, blob, blobs } from './critters';
import { key, ring } from './jingle';
import { CALM, T, WALL, bench, box, drawRug, heart, npc, plant, shadow, sprite, stand, stool, type Player, type World } from './kit';
import { LOTUS_JAR, drawLotuses, drawPads, drawSilk } from './lotus';
import { play } from './sound';

export const HOME_PLACES = 5;
const ACROSS = 3;
const [FEWEST, MOST] = [2, 4];
// Old phones cannot draw a house taller than this many floors.
const FLOORS = 21;

type Kit = 'pond' | 'stars' | 'piano' | 'tea' | 'fish' | 'plants' | 'bench' | 'pillows' | 'frogs' | 'candles' | 'toys' | 'desk';
interface Look { names: string[]; wall: string; kit: Kit; rug?: string; floor?: [string, string, string] }
export interface Room { name: string; look: Look; pieces: number }

const TILES: [string, string, string][] = [['#f3dfc0', '#e8c9a8', '#d9b691'], ['#f7dfe2', '#eec6cd', '#dcaab5'], ['#dfe6f3', '#c8d3e8', '#b0bdd8'], ['#e6efe0', '#d2e2cc', '#b7cdb2'], ['#6b6fa6', '#62669c', '#53578a']];
const LOOKS: Look[] = [
  { names: ['Lotus room', 'Puddle room', 'Lily room'], wall: 'green', kit: 'pond', floor: TILES[3] },
  { names: ['Star room', 'Moon room', 'Quiet room'], wall: 'night', kit: 'stars', floor: TILES[4] },
  { names: ['Piano room', 'Song room', 'Humming room'], wall: 'pink', kit: 'piano' },
  { names: ['Tea room', 'Honey room', 'Cake room'], wall: 'timber', kit: 'tea' },
  { names: ['Fish room', 'Bubble room', 'Pebble room'], wall: 'tile', kit: 'fish', floor: TILES[2] },
  { names: ['Plant room', 'Fern room', 'Moss room'], wall: 'butter', kit: 'plants', rug: 'butter' },
  { names: ['Pillow room', 'Nap room', 'Cloud room'], wall: 'lilac', kit: 'pillows', rug: 'pink' },
  { names: ['Candle room', 'Amber room', 'Window room'], wall: 'stone', kit: 'candles', rug: 'pink' },
  { names: ['Frog room', 'Duck room', 'Biscuit room'], wall: 'indigo', kit: 'frogs', rug: 'butter', floor: TILES[2] },
  { names: ['Sunny room', 'Postcard room', 'Garden room'], wall: 'butter', kit: 'bench', rug: 'indigo', floor: TILES[0] },
  { names: ['Toy room', 'Puzzle room', 'Button room'], wall: 'pink', kit: 'toys', rug: 'indigo', floor: TILES[1] },
  { names: ['Letter room', 'Ink room', 'Story room'], wall: 'stone', kit: 'desk', rug: 'green' },
];

// One or two paintings to a room for as long as the house can keep growing. The first room of a floor gives up a place for its stairs.
export function planRooms(pieces: number): Room[][] {
  if (pieces < 1) return [];
  const fits = (floors: number, per: number) => floors * (ACROSS * per - 1) + 1;
  let per = FEWEST;
  while (per < MOST && fits(FLOORS, per) < pieces) per++;
  let floors = 1;
  while (fits(floors, per) < pieces) floors++;
  const counts = Array<number>(Math.min(pieces, floors * ACROSS)).fill(1);
  const most = (i: number) => (i % ACROSS || i >= (floors - 1) * ACROSS ? per : per - 1);
  for (let left = pieces - counts.length, i = 0; left > 0; i++) {
    const at = i % counts.length;
    if (counts[at] <= Math.floor(i / counts.length) && counts[at] < most(at)) { counts[at]++; left--; }
  }
  const rooms = counts.map((n, i) => {
    const look = LOOKS[i % LOOKS.length];
    const round = Math.floor(i / LOOKS.length);
    return { name: look.names[round] ?? `${look.names[0]} ${round + 1}`, look, pieces: n };
  });
  return Array.from({ length: floors }, (_, i) => rooms.slice(i * ACROSS, (i + 1) * ACROSS));
}

const PILLOW = (color: string, light: string) => sprite(30, 16, (c) => { blob(c, 15, 9, 14, 6, LINE); blob(c, 15, 9, 13, 5, color); blob(c, 14, 7, 9, 2, light); px(c, LINE, 15, 8, 1, 2); });
const CANDLE = sprite(12, 30, (c) => { px(c, LINE, 1, 24, 10, 6); px(c, '#efc04a', 2, 25, 8, 4); px(c, LINE, 3, 9, 6, 16); px(c, '#fffaf4', 4, 10, 4, 15); px(c, '#dcd2de', 7, 10, 1, 15); });
const BLOCKS = sprite(34, 30, (c) => { box(c, 0, 16, 16, 14, '#e58ca2'); box(c, 17, 16, 16, 14, '#8d9cd6'); box(c, 9, 2, 16, 15, '#efd069'); heart(c, '#fffaf0', 8, 22); px(c, '#fffaf0', 22, 20, 6, 6); px(c, '#9e4d68', 14, 6, 5, 6); });
const DESK = sprite(50, 34, (c) => { for (const x of [2, 43]) { px(c, LINE, x, 24, 5, 10); px(c, '#c48f63', x + 1, 24, 3, 9); } box(c, 0, 10, 50, 16, '#dba878'); px(c, '#eac290', 1, 11, 48, 4); box(c, 8, 5, 16, 9, '#fffaf4'); px(c, '#8d9cd6', 11, 8, 9, 1); px(c, '#8d9cd6', 11, 10, 6, 1); px(c, LINE, 36, 4, 6, 8); px(c, '#36407f', 37, 7, 4, 4); px(c, '#fffaf0', 39, 0, 1, 7); });

const PIANO = sprite(62, 46, (c) => {
  box(c, 0, 4, 62, 42, '#8a5548'); px(c, '#a86d5a', 2, 6, 58, 3); box(c, 0, 0, 62, 7, '#a86d5a');
  px(c, '#6d4038', 5, 11, 52, 12); box(c, 22, 9, 18, 13, '#fffaf4'); for (const y of [12, 15, 18]) px(c, '#8d9cd6', 25, y, 12);
  box(c, 1, 24, 60, 10, '#fffaf4'); for (let x = 5; x < 58; x += 4) { px(c, '#c9b9c4', x, 29, 1, 4); if (x % 12 !== 1) px(c, LINE, x - 1, 25, 3, 5); }
  px(c, '#6d4038', 5, 36, 52, 8); px(c, '#efc04a', 26, 40, 4, 3); px(c, '#efc04a', 33, 40, 4, 3);
});
const TEA = sprite(64, 34, (c) => {
  for (const x of [10, 49]) { px(c, LINE, x, 22, 6, 12); px(c, '#99583d', x + 1, 22, 4, 11); }
  blobs(c, [[32, 18, 31, 9, '#b5714f']]); blob(c, 32, 17, 28, 7, '#cf8f68');
  blobs(c, [[32, 11, 8, 6, '#8fc0a0']]); px(c, LINE, 40, 8, 6, 3); px(c, '#8fc0a0', 40, 9, 4, 2); px(c, LINE, 30, 2, 5, 4); px(c, '#efc04a', 31, 3, 3, 2); px(c, '#b9e0b0', 27, 8, 3, 4);
  for (const x of [12, 50]) { px(c, LINE, x - 4, 15, 9, 6); px(c, '#fffaf4', x - 3, 16, 7, 4); px(c, '#b9803a', x - 2, 16, 5, 1); }
});
const TANK = sprite(116, 60, (c) => {
  box(c, 0, 40, 116, 20, '#c48f63'); px(c, '#dba878', 2, 41, 112, 3); for (const x of [38, 77]) px(c, '#99583d', x, 46, 1, 12); for (const x of [32, 71, 82]) px(c, '#efc04a', x, 51, 3, 2);
  box(c, 2, 0, 112, 42, '#7fc3d2'); px(c, '#a9dde2', 3, 4, 110, 5); px(c, '#f6dea9', 3, 1, 110, 3); px(c, '#efd9ac', 3, 36, 110, 5);
  for (const [x, h] of [[14, 20], [20, 14], [92, 23], [98, 16], [58, 10]]) for (let i = 0; i < h; i++) px(c, i % 5 < 2 ? '#8fce9a' : '#5f9a63', x + (i % 6 < 3 ? 0 : 1), 35 - i, 3);
  for (const [x, w] of [[34, 9], [44, 6], [76, 8]]) { px(c, LINE, x, 33, w, 5); px(c, '#b7a6c9', x + 1, 34, w - 2, 3); }
});
const FISH = ['#f29a4e', '#f392a4', '#f7d154', '#c3b5ea', '#fffaf4'].map((color) => sprite(13, 9, (c) => { blobs(c, [[5, 4, 4, 2, color]]); px(c, LINE, 9, 1, 4, 7); px(c, color, 10, 2, 2, 5); px(c, LINE, 3, 3, 1, 2); }));
const PHRASES = [[0, 4, 7, 12, 11, 7, 4, 7], [9, 5, 0, 5, 9, 12, 9, 5], [7, 11, 14, 11, 7, 2, 7, 4]];

export function furnisher(
  world: World, ctx: Ctx,
  sit: (label: string, x: number, y: number, from: [number, number], z: number, extra?: (p: Player) => void) => void,
  block: (x: number, y: number, w: number, h?: number) => void,
) {
  const KITS: Record<Kit, (x: number, y: number) => void> = {
    pond(x, y) {
      const [cx, cy] = [x + 112, y + 62];
      blob(ctx, cx, cy, 66, 29, LINE); blob(ctx, cx, cy, 65, 28, '#d9c9d2'); blob(ctx, cx, cy - 1, 63, 26, '#f3e7ec'); blob(ctx, cx, cy, 58, 23, '#c5a9bb'); blob(ctx, cx, cy + 1, 57, 22, '#7cb9c7'); blob(ctx, cx, cy + 3, 55, 19, '#8acad2');
      drawPads(ctx, cx - 2, cy);
      world.under.push((c, t) => { for (let i = 0; i < 4; i++) { const k = (CALM.matches ? 0.5 : t * 0.35 + i / 4) % 1; px(c, `rgb(255 255 255 / ${0.7 * (1 - k)})`, cx + [-30, 10, 36, -8][i] - 3 - k * 5, cy + [2, -6, 8, 9][i], 6 + k * 10); } });
      world.things.push({ y: cy, draw: (c, t) => drawLotuses(c, cx - 2, cy, t, false) }, { y: cy + 24, draw: (c, t) => drawLotuses(c, cx - 2, cy, t, true) });
      block(cx - 56, y + 40, 112, 48);
      world.spots.push({ x: cx, y: y + 30, hit: [cx - 60, y + 36, 120, 54], label: 'Make a wish', marker: [cx, y + 28], reach: 22, use(p) { p.burst('water', cx, cy, 6); p.burst('spark', cx, cy - 10, 10); play('secret'); } });
    },
    stars(x, y) {
      const wall = y - WALL * T;
      world.under.push((c, t) => {
        for (let i = 0; i < 26; i++) { const lit = CALM.matches || Math.sin(t * 1.1 + i * 2.3) > -0.3; const [sx, sy] = [x - 28 + ((i * 97) % 272), wall + 13 + ((i * 41) % 48)]; if (sx < x - 30 || sx > x + 196) continue; px(c, lit ? '#fff1ab' : '#8f93cc', sx, sy); if (lit && i % 4 === 0) { px(c, '#fff1ab', sx - 1, sy, 3); px(c, '#fff1ab', sx, sy - 1, 1, 3); } }
        for (let i = 0; i < 18; i++) if (CALM.matches || Math.sin(t * 0.8 + i * 1.7) > 0) px(c, '#aeb2e0', x - 20 + ((i * 71) % 250), y + 8 + ((i * 37) % 80), 2, 2);
      });
      for (const [dx, dy, color, light] of [[80, 76, '#8f7cc4', '#b3a2e0'], [144, 76, '#e58ca2', '#f6a7b4']] as const) { world.things.push(stand(x + dx, y + dy, PILLOW(color, light))); sit('Look at the stars', x + dx, y + dy - 4, [x + dx, y + dy + 8], y + dy + 1, (p) => p.burst('spark', x + dx, y + dy - 40, 8)); }
      world.things.push({ y: y + 74, draw(c, t) { shadow(c, x + 106, y + 74, 12); blob(c, x + 112, y + 66, 8, 7, LINE); blob(c, x + 112, y + 66, 7, 6, Math.sin(t) > 0 || CALM.matches ? '#fff1ab' : '#ffe58a'); blob(c, x + 115, y + 64, 5, 5, '#f7d154'); px(c, LINE, x + 107, y + 72, 11, 3); } });
      block(x + 104, y + 62, 16, 12);
      world.glow.push({ x: x + 112, y: y + 64, r: 60, on: () => true });
    },
    piano(x, y) {
      let tune = 0;
      world.things.push(stand(x + 112, y + 76, PIANO), plant(x + 56, y + 80, '#efc269'), stand(x + 170, y + 82, LOTUS_JAR, 22));
      block(x + 81, y + 58, 62, 18); block(x + 48, y + 68, 14, 12); block(x + 160, y + 68, 18, 12);
      world.spots.push({ x: x + 112, y: y + 89, hit: [x + 80, y + 30, 64, 48], label: 'Play the piano', marker: [x + 112, y + 26], reach: 22, use(p) { PHRASES[tune++ % PHRASES.length].forEach((step, i) => { ring(key(step - 12), i * 0.17, 1.1, 0.09); if (i % 4 === 0) ring(key(step - 24), i * 0.17, 1.6, 0.06); }); p.burst('heart', x + 112, y + 34, 5); } });
    },
    tea(x, y) {
      drawSilk(ctx, x + 50, y + 36, 124, 58);
      world.things.push(stand(x + 112, y + 76, TEA));
      block(x + 82, y + 60, 60, 14);
      for (const [dx, color, light] of [[66, '#e58ca2', '#f6a7b4'], [158, '#8d9cd6', '#b3bdec']] as const) { world.things.push(stand(x + dx, y + 76, PILLOW(color, light))); sit('Sit for tea', x + dx, y + 72, [x + dx, y + 86], y + 77, (p) => p.burst('heart', x + dx, y + 36, 3)); }
      world.things.push({ y: y + 77, draw(c, t) { for (let i = 0; i < 2; i++) { const rise = CALM.matches ? 8 : (t * 8 + i * 9) % 18; px(c, `rgb(255 255 255 / ${0.6 * (1 - rise / 18)})`, x + 112 + Math.round(Math.sin(t * 2 + i) * 2), y + 40 - rise, 2, 3); } } });
    },
    fish(x, y) {
      const [left, top] = [x + 54, y + 20];
      let fed = -9;
      world.things.push(stand(x + 112, y + 80, TANK), { y: y + 80.5, draw(c, t) {
        const time = CALM.matches ? 3 : t;
        FISH.forEach((art, i) => {
          const speed = 0.16 + i * 0.03;
          const way = time * speed + i * 1.7;
          const right = Math.sin(way) > 0;
          const fx = left + 52 - Math.cos(way) * 42;
          const fy = top + (t - fed < 4 ? 8 + i * 2 : 9 + ((i * 7) % 20)) + Math.sin(time * 1.4 + i) * 2;
          c.save(); c.translate(Math.round(fx), Math.round(fy)); if (right) c.scale(-1, 1); c.drawImage(art, right ? -13 : 0, 0); c.restore();
        });
        for (let i = 0; i < 5; i++) { const k = (time * 0.4 + i / 5) % 1; px(c, '#e4f7f7', left + 88 + Math.round(Math.sin(time * 2 + i) * 2), top + 32 - k * 27, 2, 2); }
        if (t - fed < 2.5) for (let i = 0; i < 7; i++) px(c, '#c48f63', left + 32 + i * 7, top + 5 + (t - fed) * (4 + (i % 3) * 2), 2, 1);
        if (fed === 0) fed = t;
      } });
      block(x + 54, y + 60, 116, 20);
      world.glow.push({ x: x + 112, y: y + 44, r: 60, on: () => true });
      world.spots.push({ x: x + 112, y: y + 91, hit: [left, top, 116, 60], label: 'Feed the fish', marker: [x + 112, y + 14], reach: 22, use() { fed = 0; play('soft'); } });
    },
    plants(x, y) { for (const [dx, dy, pot] of [[40, 78, '#f392a4'], [66, 88, '#efc269'], [150, 88, '#8d9cd6'], [178, 78, '#f392a4']] as const) { world.things.push(plant(x + dx, y + dy, pot)); block(x + dx - 7, y + dy - 10, 14, 10); } },
    bench(x, y) { world.things.push(bench(x + 88, y + 74)); block(x + 90, y + 64, 44, 10); sit('Sit on the bench', x + 112, y + 71, [x + 112, y + 88], y + 75); },
    pillows(x, y) { for (const [dx, dy, color, light] of [[70, 72, '#e58ca2', '#f6a7b4'], [112, 82, '#efd069', '#f8eab5'], [154, 72, '#9aca99', '#b9e0b0']] as const) { world.things.push(stand(x + dx, y + dy, PILLOW(color, light))); sit('Flop on a pillow', x + dx, y + dy - 4, [x + dx, y + dy + 8], y + dy + 1); } },
    frogs(x, y) { world.things.push(npc('frog', x + 74, y + 76, 'right'), npc('frog', x + 112, y + 86, 'down'), npc('frog', x + 150, y + 76, 'left')); for (const dx of [68, 106, 144]) block(x + dx, y + 68, 12, 10); },
    candles(x, y) {
      for (const [dx, dy] of [[60, 80], [112, 88], [164, 80]]) {
        const [cx, cy] = [x + dx, y + dy];
        world.things.push({ y: cy, draw(c, t) { shadow(c, cx - 6, cy, 12); c.drawImage(CANDLE, cx - 6, cy - 30); blob(c, cx, cy - 24 + Math.round(Math.sin(t * 8 + dx) * 0.6), 1, 2, '#f7b04a'); px(c, '#fff1ab', cx, cy - 24, 1, 2); } });
        world.glow.push({ x: cx, y: cy - 22, r: 34, on: () => true });
        block(cx - 6, cy - 8, 12, 6);
      }
    },
    toys(x, y) { world.things.push(stand(x + 80, y + 80, BLOCKS), npc('bunny', x + 144, y + 82, 'left')); block(x + 66, y + 68, 28, 10); block(x + 138, y + 70, 12, 10); },
    desk(x, y) { world.things.push(stand(x + 112, y + 78, DESK), stool(x + 156, y + 80)); block(x + 90, y + 66, 44, 10); sit('Sit and write', x + 156, y + 72, [x + 174, y + 82], y + 81); },
  };
  return ({ kit, rug }: Look, x: number, y: number) => {
    if (rug) drawRug(ctx, x + 112, y + 34, 58, rug);
    KITS[kit](x, y);
  };
}
