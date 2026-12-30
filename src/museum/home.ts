import { px, random, sheet, type Ctx } from './art';
import { HIDING, hamper } from './hamper';
import { LINE, blob, blobs } from './critters';
import { DRAW } from './wire';
import { HOME_PLACES, furnisher, planRooms } from './rooms';
import {
  T, WALL, bench, box, cat, downDoor, drawDoorway, drawFloor, drawTiles, drawLintel, drawOpening, drawRug, drawStrip, drawWall, drawWindow, frontDoor, hang, heart, plant, shadow, shine, sprite, stand, stool,
  type MuseumData, type Player, type Spot, type World,
} from './kit';
import { drawSketch } from './sketch';
import { BATH, BED as IN_BED, CLOG, drawMess } from './washroom';
import type { Life } from './life';
import { LOTUS_JAR, PALM_TRAY, SILVER_BOWL, TINY_TEMPLE, drawKrama, drawSilk } from './lotus';
import { play, playing, toggleTune } from './sound';

const BACK = 6;
const FRONT = 7;
const COLS = 58;

const BOOKS = [
  ['The Snail Who Was Early', 'He got there. Everybody cried.'],
  ['One Hundred Soups', 'Page 1: soup. Page 2: more soup.'],
  ['A Field Guide to Puddles', 'Best viewed from above, in boots.'],
  ['How to Nap', 'The rest of the pages are blank. Very good book.'],
  ['The Moon Has a Cold', 'It gets better by Thursday.'],
  ['Frogs: Are They Listening?', 'Yes.'],
];

const legs = (c: Ctx, w: number, h: number, color = '#c48f63') => {
  for (const x of [2, w - 6]) { px(c, LINE, x, h - 7, 4, 7); px(c, color, x + 1, h - 7, 2, 6); }
};

const FRIDGE = sprite(26, 50, (c) => {
  box(c, 0, 0, 26, 50, '#a9d3d3');
  px(c, '#c9e8e4', 2, 2, 22, 3); px(c, '#86b5ba', 21, 3, 3, 44);
  px(c, LINE, 1, 18, 24, 1); px(c, '#fffaf0', 4, 8, 2, 7); px(c, '#fffaf0', 4, 23, 2, 10);
  px(c, '#fffaf0', 12, 25, 7, 8); px(c, '#f392a4', 14, 24, 3, 2); px(c, '#8d9cd6', 14, 28, 3, 3); px(c, '#efd069', 14, 9, 4, 4);
});
const COUNTER = (w: number, inside: (c: Ctx) => void) => sprite(w, 34, (c) => {
  box(c, 0, 10, w, 24, '#f6dea9');
  for (let x = 2; x < w - 8; x += 16) { px(c, '#d6b898', x, 18, 14, 14); px(c, '#fbeecb', x + 1, 19, 12, 12); px(c, '#c48f63', x + 6, 21, 3, 1); }
  px(c, LINE, 0, 9, w, 9); px(c, '#e8a87a', 1, 10, w - 2, 6); px(c, '#f5c79f', 1, 10, w - 2, 2);
  inside(c);
});
const SINK = COUNTER(48, (c) => {
  px(c, LINE, 13, 10, 22, 6); px(c, '#c5d3e0', 14, 11, 20, 4); px(c, '#8fa5be', 14, 11, 20, 1);
  px(c, LINE, 22, 1, 4, 10); px(c, '#dfe8ef', 23, 2, 2, 8); px(c, LINE, 22, 1, 7, 3); px(c, '#dfe8ef', 23, 2, 5, 1);
  px(c, LINE, 38, 4, 6, 8); px(c, '#f392a4', 39, 5, 4, 6);
});
const PANTRY = COUNTER(32, (c) => {
  for (const [x, color] of [[3, '#e8606a'], [12, '#f4df93'], [21, '#9aca99']] as const) { px(c, LINE, x, 2, 8, 10); px(c, color, x + 1, 4, 6, 7); px(c, '#fffaf0', x + 1, 3, 6, 2); }
});
const STOVE = sprite(34, 38, (c) => {
  box(c, 0, 12, 34, 26, '#f392a4'); px(c, '#f9b7c1', 2, 13, 30, 2);
  px(c, LINE, 5, 21, 24, 13); px(c, '#6b4a5a', 6, 22, 22, 11); px(c, '#ed9556', 8, 28, 18, 4); px(c, '#efd069', 11, 30, 12, 2); px(c, '#fffaf0', 6, 18, 22, 1);
  px(c, LINE, 0, 11, 34, 5); px(c, '#6d6a80', 1, 12, 32, 3);
  px(c, LINE, 6, 2, 16, 11); px(c, '#8d9cd6', 7, 4, 14, 8); px(c, '#b3bdec', 7, 4, 14, 2); px(c, LINE, 3, 5, 22, 2); px(c, LINE, 12, 0, 4, 3);
});
const TABLE = sprite(56, 30, (c) => {
  legs(c, 56, 30);
  px(c, LINE, 0, 6, 56, 18); px(c, '#fbeecb', 1, 7, 54, 12); px(c, '#e3b98b', 1, 19, 54, 4);
  px(c, LINE, 13, 7, 30, 16); drawKrama(c, 14, 7, 28, 15);
  blobs(c, [[28, 10, 8, 3, '#d6b898']]); blobs(c, [[25, 7, 2, 2, '#e8606a'], [31, 7, 2, 2, '#f7c04a']]);
});
const SHELF = sprite(80, 74, (c) => {
  box(c, 0, 0, 80, 74, '#c48f63'); px(c, '#dba878', 2, 2, 76, 2);
  const rand = random(21);
  const ink = ['#e58ca2', '#8d9cd6', '#efd069', '#8dbc8e', '#f3a489', '#c3b5ea', '#fbeecb'];
  for (let row = 0; row < 4; row++) {
    const y = 5 + row * 17;
    px(c, '#7d5648', 3, y, 74, 14);
    let x = 4;
    while (x < 72) {
      if (rand() > 0.86) { blob(c, x + 4, y + 10, 3, 3, ink[Math.floor(rand() * 7)]); x += 10; continue; }
      const w = 3 + Math.floor(rand() * 3);
      const h = 9 + Math.floor(rand() * 5);
      px(c, ink[Math.floor(rand() * 7)], x, y + 14 - h, w, h); px(c, 'rgb(255 255 255 / .35)', x, y + 14 - h, 1, h); px(c, 'rgb(60 30 50 / .3)', x + w - 1, y + 14 - h, 1, h);
      x += w;
    }
  }
});
const SOFA = sprite(68, 36, (c) => {
  box(c, 4, 0, 60, 26, '#8fc0a0'); px(c, '#acd5b5', 6, 1, 56, 3);
  legs(c, 68, 36);
  box(c, 6, 14, 56, 18, '#a5cfad'); px(c, '#bfe0c2', 8, 15, 52, 3); px(c, LINE, 34, 15, 1, 11); px(c, '#7dab8c', 7, 26, 54, 5);
  box(c, 0, 9, 11, 24, '#8fc0a0'); box(c, 57, 9, 11, 24, '#8fc0a0'); px(c, '#acd5b5', 2, 10, 7, 3); px(c, '#acd5b5', 59, 10, 7, 3);
  box(c, 12, 6, 13, 12, '#f5b3bf'); heart(c, '#fffaf0', 18, 11);
  px(c, LINE, 40, 0, 15, 21); drawKrama(c, 41, 1, 13, 19);
});
const ARMCHAIR = sprite(38, 38, (c) => {
  legs(c, 38, 38);
  box(c, 3, 0, 32, 26, '#e88fa3'); px(c, '#f6b3c0', 5, 1, 28, 3);
  box(c, 6, 17, 26, 17, '#f3a4b4'); px(c, '#f9c3cd', 8, 18, 22, 3);
  box(c, 0, 12, 9, 23, '#e88fa3'); box(c, 29, 12, 9, 23, '#e88fa3');
  for (const [x, y] of [[12, 7], [19, 10], [26, 7]]) px(c, '#c96f86', x, y, 2, 2);
});
const LAMP = (lit: boolean) => sprite(20, 50, (c) => {
  px(c, LINE, 8, 16, 4, 32); px(c, '#c48f63', 9, 16, 2, 31); px(c, LINE, 3, 46, 14, 4); px(c, '#c48f63', 4, 47, 12, 2);
  for (let y = 0; y < 16; y++) { const w = 10 + Math.floor(y / 2); px(c, LINE, 10 - w / 2 - 1, y, w + 2, 1); if (y && y < 15) px(c, lit ? '#ffeaa3' : '#d9c7a4', 10 - w / 2, y, w, 1); }
  px(c, lit ? '#fff7d3' : '#e8d9b8', 6, 2, 3, 11);
});
const LAMPS = [LAMP(false), LAMP(true)];
const PLAYER = sprite(34, 36, (c) => {
  legs(c, 34, 36); box(c, 0, 14, 34, 17, '#c48f63'); px(c, '#dba878', 2, 15, 30, 2); px(c, LINE, 17, 17, 1, 13); px(c, '#efd069', 14, 23, 2, 2); px(c, '#efd069', 19, 23, 2, 2);
  box(c, 3, 6, 28, 10, '#8d9cd6'); px(c, '#aab5e6', 4, 7, 26, 1); blob(c, 14, 9, 8, 2, LINE); blob(c, 14, 9, 3, 1, '#f392a4'); px(c, LINE, 24, 5, 2, 6);
});
const COFFEE = sprite(44, 20, (c) => { legs(c, 44, 20); blobs(c, [[22, 8, 20, 5, '#dba878']]); blob(c, 22, 7, 18, 3, '#eac290'); });
const WARDROBE = sprite(44, 72, (c) => {
  box(c, 0, 2, 44, 68, '#eac290'); px(c, LINE, 0, 0, 44, 6); px(c, '#f6dea9', 1, 1, 42, 4);
  for (const x of [4, 23]) { px(c, '#c48f63', x, 10, 17, 54); px(c, '#f3d3a4', x + 2, 12, 13, 50); }
  heart(c, '#e58ca2', 12, 34); heart(c, '#e58ca2', 31, 34); px(c, LINE, 19, 38, 2, 5); px(c, LINE, 23, 38, 2, 5);
  px(c, LINE, 3, 69, 6, 3); px(c, LINE, 35, 69, 6, 3);
});
const NIGHTSTAND = sprite(18, 26, (c) => { legs(c, 18, 26); box(c, 0, 4, 18, 18, '#eac290'); px(c, '#c48f63', 3, 11, 12, 1); px(c, LINE, 8, 14, 2, 2); });
const VANITY = sprite(40, 56, (c) => {
  blobs(c, [[20, 14, 12, 12, '#f6dea9']]); blob(c, 20, 14, 10, 10, '#b9e0e6'); px(c, '#e2f5f5', 14, 9, 3, 7); px(c, '#e2f5f5', 18, 7, 2, 4);
  legs(c, 40, 56); box(c, 0, 30, 40, 18, '#f5b3bf'); px(c, '#fbd0d6', 2, 31, 36, 3); px(c, '#d97f98', 4, 40, 32, 1); px(c, LINE, 19, 42, 3, 2);
  px(c, LINE, 4, 23, 5, 8); px(c, '#c3b5ea', 5, 25, 3, 5); px(c, LINE, 30, 25, 6, 6); px(c, '#efd069', 31, 26, 4, 4);
});
const BED = sprite(52, 72, (c) => {
  box(c, 0, 0, 52, 40, '#eac290'); px(c, '#f6dea9', 2, 2, 48, 3); heart(c, '#e58ca2', 26, 11);
  px(c, LINE, 1, 24, 50, 47); px(c, '#fffaf4', 2, 25, 48, 45);
  box(c, 8, 20, 36, 14, '#ffffff'); px(c, '#e6dceb', 10, 31, 32, 2);
});
const QUILT = sprite(52, 40, (c) => {
  box(c, 0, 0, 52, 40, '#f5a9ba'); px(c, '#fffaf4', 1, 1, 50, 6); px(c, '#e6dceb', 1, 6, 50, 1);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) if ((x + y) % 2) px(c, '#f9c8d1', 2 + x * 8, 8 + y * 9, 8, 9);
  drawKrama(c, 1, 21, 50, 14); px(c, '#d97f98', 1, 36, 50, 3);
});
const TEDDY = sprite(32, 34, (c) => {
  blobs(c, [[16, 29, 14, 3, '#8d9cd6'], [9, 5, 3, 3, '#dba878'], [23, 5, 3, 3, '#dba878'], [16, 22, 7, 6, '#dba878'], [8, 21, 2, 3, '#dba878'], [24, 21, 2, 3, '#dba878'], [10, 28, 3, 2, '#dba878'], [22, 28, 3, 2, '#dba878'], [16, 10, 8, 7, '#dba878']]);
  blob(c, 16, 22, 4, 4, '#f3d3a4'); blob(c, 16, 13, 3, 2, '#f3d3a4'); px(c, LINE, 12, 9, 2, 3); px(c, LINE, 19, 9, 2, 3); px(c, LINE, 15, 12, 3, 1); px(c, '#f28497', 9, 12, 2, 1); px(c, '#f28497', 22, 12, 2, 1);
  px(c, '#f2849e', 12, 17, 9, 2);
});
const TUB = sprite(66, 44, (c) => {
  px(c, LINE, 5, 0, 4, 14); px(c, '#efd069', 6, 1, 2, 12); px(c, LINE, 5, 0, 10, 4); px(c, '#efd069', 6, 1, 8, 2);
  blobs(c, [[33, 18, 30, 8, '#fffaf4']]); blob(c, 33, 18, 26, 5, '#8acad2'); px(c, '#b6e3e2', 16, 16, 12, 1); px(c, '#b6e3e2', 34, 20, 14, 1);
});
const TUB_FRONT = sprite(66, 28, (c) => {
  for (let y = 0; y < 22; y++) { const inset = y < 14 ? 1 + Math.floor(y / 6) : 3 + (y - 13); px(c, LINE, inset, y, 66 - inset * 2); if (y < 21) px(c, y > 15 ? '#dcd2de' : '#fffaf4', inset + 1, y, 64 - inset * 2); }
  px(c, '#ffffff', 2, 1, 62, 3); px(c, '#dcd2de', 3, 4, 60, 1);
  for (const x of [10, 50]) { px(c, LINE, x, 21, 7, 6); px(c, '#efd069', x + 1, 21, 5, 5); }
});
const TOILET = sprite(24, 42, (c) => {
  box(c, 2, 0, 20, 18, '#fffaf4'); px(c, '#dcd2de', 18, 2, 2, 14); px(c, '#efd069', 5, 4, 4, 2);
  px(c, LINE, 7, 30, 11, 12); px(c, '#f0e8ee', 8, 30, 9, 11);
  blobs(c, [[12, 25, 9, 6, '#fffaf4']]); blob(c, 12, 24, 6, 3, '#f5b3bf'); blob(c, 12, 24, 4, 2, '#fbd0d6');
});
const BASIN = sprite(26, 40, (c) => {
  px(c, LINE, 9, 18, 9, 22); px(c, '#f0e8ee', 10, 18, 7, 21); px(c, '#dcd2de', 15, 18, 2, 21);
  blobs(c, [[13, 14, 11, 5, '#fffaf4']]); blob(c, 13, 13, 7, 2, '#a5d7da'); px(c, LINE, 11, 3, 4, 8); px(c, '#efd069', 12, 4, 2, 6);
});
const EASEL = sprite(40, 62, (c) => {
  for (let i = 0; i < 60; i++) for (const d of [-1, 1]) { px(c, LINE, 19 + d * (2 + i * 0.26), 2 + i, 4, 1); px(c, '#c48f63', 20 + d * (2 + i * 0.26), 2 + i, 2, 1); }
  box(c, 4, 8, 32, 34, '#fffaf4'); px(c, '#ece3e6', 6, 38, 28, 2); px(c, LINE, 2, 41, 36, 5); px(c, '#dba878', 3, 42, 34, 3);
});
const PAINTS = sprite(48, 34, (c) => {
  legs(c, 48, 34); px(c, LINE, 0, 14, 48, 14); px(c, '#eac290', 1, 15, 46, 9); px(c, '#c48f63', 1, 24, 46, 3);
  for (const [x, color] of [[4, '#e8606a'], [13, '#efd069'], [22, '#8d9cd6']] as const) { px(c, LINE, x, 9, 8, 9); px(c, '#fffaf0', x + 1, 12, 6, 5); px(c, color, x + 1, 10, 6, 3); }
  px(c, LINE, 34, 7, 9, 11); px(c, '#9aca99', 35, 9, 7, 8); for (const [x, color] of [[35, '#e58ca2'], [38, '#c48f63'], [41, '#8d9cd6']] as const) { px(c, LINE, x, 0, 2, 9); px(c, color, x, 0, 2, 3); }
});

// Old phones cannot draw a canvas taller than 4096 pixels.
const MOST = 200;

export function buildHome({ pieces, ...rest }: MuseumData, pixels: Map<string, HTMLCanvasElement>, life: Life): World {
  const data = { ...rest, pieces: pieces.slice(0, MOST) };
  life.pieces = data.pieces.map(({ id }) => id);
  const plan = planRooms(data.pieces.length - HOME_PLACES);
  const floors = plan.length + 1;
  const back = floors * (WALL + BACK);
  const front = back + WALL + BACK;
  const rows = front + WALL + FRONT + 1;
  const mid = (COLS * T) / 2;
  const edge = (rows - 1) * T;
  const [base, ctx] = sheet(COLS * T, rows * T);
  const world: World = {
    name: 'inside', cols: COLS, rows, solid: new Uint8Array(COLS * rows).fill(1), base, under: [], things: [], spots: [], over: [], glow: [], zones: [],
    start: [mid, rows * T - 34],
    doors: [downDoor('garden', mid, rows)],
  };
  const fill = (value: number, x: number, y: number, w: number, h: number) => {
    for (let cy = Math.floor(y / T); cy < Math.ceil((y + h) / T); cy++) for (let cx = Math.floor(x / T); cx < Math.ceil((x + w) / T); cx++) world.solid[cy * COLS + cx] = value;
  };
  const block = (x: number, y: number, w: number, h = T) => fill(1, x, y, w, h);
  const spot = (s: Omit<Spot, 'hit'> & { hit?: Spot['hit'] }) => world.spots.push({ hit: [s.marker[0] - 16, s.marker[1], 32, s.y - s.marker[1] - 8], ...s });
  const hangers: [x: number, wallTop: number][] = [];

  const room = (title: string, cx: number, top: number, w: number, deep: number, wall: string, places: number[], floor?: [string, string, string]) => {
    const x = cx * T;
    const wallTop = top * T;
    const y = wallTop + WALL * T;
    drawWall(ctx, x, wallTop, w * T, wall);
    if (floor) drawTiles(ctx, x, y, w * T, deep * T, ...floor);
    else drawFloor(ctx, x, y, w * T, deep * T, cx * 7 + top);
    fill(0, x, y, w * T, deep * T);
    world.zones.push({ title, x, y, w: w * T, h: deep * T });
    for (const at of places) hangers.push([x + at, wallTop]);
    return { x, y, wallTop, w: w * T, h: deep * T };
  };
  const doorway = (x: number, top: number, wall: string, text: string) => {
    drawDoorway(ctx, x, top * T);
    fill(0, x, top * T, 32, WALL * T);
    world.over.push((c) => drawLintel(c, x, top * T, wall, text));
  };
  const lamp = (id: string, x: number, y: number) => {
    world.things.push({ y, draw(c) { shadow(c, x - 7, y, 14); c.drawImage(LAMPS[life.lit(id) ? 1 : 0], x - 10, y - 50); } });
    world.glow.push({ x, y: y - 40, r: 46, on: () => life.lit(id) });
    block(x - 7, y - 14, 14, 12);
    spot({ x, y: y + 11, label: () => (life.lit(id) ? 'Lamp off' : 'Lamp on'), marker: [x, y - 52], use: () => { life.flip(id); play('soft'); } });
  };
  const sit = (label: string, x: number, y: number, from: [number, number], z: number, extra?: (p: Player) => void) =>
    spot({ x: from[0], y: from[1], label, marker: [x, y - 34], hit: [x - 20, y - 30, 40, 34], use(p) { p.rest({ x, y, z, dir: 'down', cut: 36, off: from }); play('soft'); extra?.(p); } });

  const furnish = furnisher(world, ctx, sit, block);
  const living = room('Living room', 20, front, 18, FRONT, 'butter', [48, 196]);
  const nook = room('Book nook', 39, front, 18, FRONT, 'green', [158]);
  const bedroom = room('Bedroom', 15, back, 23, BACK, 'pink', [160]);
  const studio = room('Art room', 39, back, 18, BACK, 'indigo', [36, 108, 180]);
  const kitchen = room('Kitchen', 1, front, 18, FRONT, 'timber', [184, 252], ['#f3dfc0', '#e8c9a8', '#d9b691']);
  const wash = room('Washroom', 1, back, 13, BACK, 'tile', [170], ['#e4eef0', '#cfe2e6', '#b7d0d6']);
  const visitors = room('Visitor paintings', 1, back - WALL - BACK, COLS - 2, BACK, 'stone', []);
  doorway(studio.x + 240, back, 'indigo', 'VISITORS');
  plan.forEach((rooms, i) => {
    const top = back - (i + 2) * (WALL + BACK);
    rooms.forEach(({ name, look, pieces }, k) => {
      const door = k === 0 && i < plan.length - 1;
      const span = door ? 216 : 288;
      const made = room(name, 39 - k * 19, top, 18, BACK, look.wall, Array.from({ length: pieces }, (_, n) => (span * (n + 0.5)) / pieces), look.floor);
      furnish(look, made.x, made.y);
    });
    doorway(studio.x + 240, top + WALL + BACK, i ? plan[i - 1][0].look.wall : 'stone', 'MORE');
  });
  drawWindow(ctx, kitchen.x + 58, kitchen.wallTop + 14);
  px(ctx, '#8dbc8e', kitchen.x + 8, kitchen.y + 58, 128, 50); px(ctx, '#b2d7a7', kitchen.x + 12, kitchen.y + 61, 120, 44); px(ctx, '#8dbc8e', kitchen.x + 15, kitchen.y + 64, 114, 38);
  const kitchenFoot = kitchen.y + T;
  ctx.drawImage(PALM_TRAY, kitchen.x + 96, kitchen.wallTop + 14);
  world.things.push(
    stand(kitchen.x + 24, kitchenFoot, FRIDGE), stand(kitchen.x + 74, kitchenFoot, SINK), stand(kitchen.x + 116, kitchenFoot, STOVE),
    stand(kitchen.x + 64, kitchen.y + 92, TABLE), stool(kitchen.x + 24, kitchen.y + 90), stool(kitchen.x + 104, kitchen.y + 90),
    stand(kitchen.x + 268, kitchen.y + 7 * T - 4, PANTRY), stand(kitchen.x + 222, kitchen.y + 7 * T - 6, LOTUS_JAR, 22),
  );
  world.things.push({
    y: kitchenFoot + 1,
    draw(c, t) {
      for (let i = 0; i < 3; i++) {
        const rise = (t * 9 + i * 8) % 24;
        c.fillStyle = `rgb(255 255 255 / ${0.55 * (1 - rise / 24)})`;
        c.fillRect(Math.round(kitchen.x + 114 + Math.sin(t * 2 + i) * 3), Math.round(kitchenFoot - 38 - rise), 3, 3);
      }
    },
  });
  block(kitchen.x + 11, kitchen.y, 26); block(kitchen.x + 50, kitchen.y, 83);
  block(kitchen.x + 16, kitchen.y + 80, 96); block(kitchen.x + 252, kitchen.y + 6 * T, 32); block(kitchen.x + 214, kitchen.y + 6 * T, 16);
  spot({
    x: kitchen.x + 24, y: kitchen.y + 27, label: () => (life.daily('milk') ? 'Take some milk' : 'Look in the fridge'), marker: [kitchen.x + 24, kitchenFoot - 52],
    use(p) {
      play('door');
      if (life.gather('milk', 'milk')) p.pop('milk', [kitchen.x + 24, kitchenFoot - 24]);
      else p.tell('More milk tomorrow');
    },
  });
  spot({ x: kitchen.x + 74, y: kitchen.y + 27, label: 'Fill the can', marker: [kitchen.x + 74, kitchenFoot - 36], use(p) { life.fill(); play('fill'); p.burst('water', kitchen.x + 74, kitchenFoot - 24, 8); p.pop('can', [kitchen.x + 74, kitchenFoot - 24]); } });
  spot({ x: kitchen.x + 116, y: kitchen.y + 27, label: 'Cook', marker: [kitchen.x + 116, kitchenFoot - 40], use: (p) => p.panel('cook') });
  sit('Sit at the table', kitchen.x + 104, kitchen.y + 82, [kitchen.x + 121, kitchen.y + 92], kitchen.y + 93);

  const { x: lx, y: ly, wallTop: lw } = living;
  const fire = lx + 122;
  drawRug(ctx, mid, ly + 44, living.h - 44, 'butter');
  drawSilk(ctx, lx + 20, ly + 48, 92, 58);
  px(ctx, LINE, fire - 25, lw + 20, 50, 60); px(ctx, '#e49078', fire - 24, lw + 21, 48, 58);
  for (let y = 0; y < 56; y += 7) for (let x = y % 14 ? 0 : 6; x < 46; x += 13) px(ctx, '#f3a489', fire - 23 + x, lw + 22 + y, Math.min(10, 46 - x), 5);
  px(ctx, LINE, fire - 28, lw + 32, 56, 8); px(ctx, '#f6dea9', fire - 27, lw + 33, 54, 6);
  blob(ctx, fire, lw + 62, 14, 12, LINE); px(ctx, LINE, fire - 14, lw + 62, 29, 18);
  for (const [x, color] of [[-22, '#8d9cd6'], [17, '#9aca99']] as const) { px(ctx, LINE, fire + x, lw + 25, 6, 8); px(ctx, color, fire + x + 1, lw + 26, 4, 6); }
  world.things.push({
    y: ly,
    draw(c, t) {
      px(c, '#a17a62', fire - 11, lw + 76, 23, 3); px(c, '#7d5648', fire - 7, lw + 73, 15, 3);
      if (!life.lit('fire')) return;
      const lick = Math.round(Math.sin(t * 9) * 1.5);
      blob(c, fire, lw + 71, 8, 6, '#ed9556'); blob(c, fire + lick, lw + 66, 4, 7, '#ed9556'); blob(c, fire - lick, lw + 73, 5, 4, '#efd069');
    },
  });
  ctx.drawImage(TINY_TEMPLE, fire - 12, lw + 21);
  world.glow.push({ x: fire, y: lw + 70, r: 60, on: () => life.lit('fire') });
  spot({ x: fire, y: ly + 13, label: () => (life.lit('fire') ? 'Put the fire out' : 'Light the fire'), marker: [fire, lw + 44], hit: [fire - 22, lw + 40, 44, 40], use(p) { if (life.flip('fire')) p.burst('spark', fire, lw + 66, 8); play('soft'); } });
  const petal = sprite(14, 24, (c) => { blobs(c, [[7, 17, 4, 5, '#8d9cd6']]); px(c, '#b3bdec', 4, 14, 2, 5); px(c, LINE, 4, 10, 7, 2); });
  world.things.push(
    stand(lx + 60, ly + 66, SOFA), stand(lx + 60, ly + 102, COFFEE), stand(lx + 266, ly + 76, PLAYER), cat(lx + 188, ly + 66),
    stand(lx + 12, ly + 108, LOTUS_JAR, 22), plant(lx + 274, ly + 108, '#efc269'),
    {
      y: ly + 103,
      draw(c) {
        if (life.s.vase) for (const [dx, up] of [[-5, 10], [5, 10], [0, 13]]) { for (let i = 0; i < up + 2; i++) px(c, '#6fae6b', lx + 60 + Math.round((dx * i) / up), ly + 88 - i); blobs(c, [[lx + 60 + dx, ly + 87 - up, 2, 2, '#f392a4']]); }
        c.drawImage(petal, lx + 53, ly + 76); c.drawImage(SILVER_BOWL, lx + 66, ly + 77);
      },
    },
    {
      y: ly + 77,
      draw(c, t) {
        if (!playing()) return;
        for (let i = 0; i < 2; i++) {
          const rise = (t * 12 + i * 14) % 28;
          const x = Math.round(lx + 262 + i * 8 + Math.sin(t * 3 + i) * 3);
          const y = Math.round(ly + 44 - rise);
          px(c, LINE, x + 2, y - 5, 1, 6); px(c, LINE, x + 2, y - 5, 3, 2); px(c, LINE, x, y, 3, 2);
        }
      },
    },
  );
  block(lx + 32, ly + 48, 64); block(lx + 38, ly + 88, 44); block(lx + 249, ly + 64, 34); block(lx + 176, ly + 52, 28);
  block(lx, ly + 96, 16); block(lx + 272, ly + 96, 16);
  sit('Sit on the sofa', lx + 76, ly + 60, [lx + 106, ly + 72], ly + 67);
  spot({
    x: lx + 60, y: ly + 78, label: () => (life.count('tulip') && !life.s.vase ? 'Put a tulip in the vase' : 'Smell the vase'), marker: [lx + 60, ly + 66], hit: [lx + 40, ly + 72, 40, 32],
    use(p) {
      if (!life.s.vase && life.setVase()) { p.burst('spark', lx + 60, ly + 74, 8); play('pick'); }
      else p.tell(life.s.vase ? 'Smells like tulips' : 'A tulip would look nice here');
    },
  });
  spot({ x: lx + 188, y: ly + 92, label: 'Pet the cat', marker: [lx + 182, ly + 46], use(p) { p.burst('heart', lx + 182, ly + 48, 5); p.tell('Prrrrrrrr'); play('soft'); life.repeat('cat', 'cat', 10); } });
  spot({ x: lx + 230, y: ly + 74, label: () => (playing() ? 'Stop the record' : 'Play a record'), marker: [lx + 266, ly + 38], hit: [lx + 249, ly + 40, 34, 36], use: () => toggleTune() });

  const { x: nx, y: ny, wallTop: nw } = nook;
  px(ctx, '#8d9cd6', nx + 104, ny + 40, 108, 66); px(ctx, '#b3bdec', nx + 108, ny + 43, 100, 60); px(ctx, '#8d9cd6', nx + 111, ny + 46, 94, 54);
  for (const [x, y] of [[126, 60], [190, 60], [158, 90]]) heart(ctx, '#c9d0f4', nx + x, ny + y);
  drawWindow(ctx, nx + 220, nw + 16);
  const flags = ['#f392a4', '#efd069', '#8d9cd6', '#fbeecb'];
  for (let i = 0; i < 9; i++) { const y = nw + 11 + Math.round(Math.sin((i / 8) * Math.PI) * 4); px(ctx, LINE, nx + 118 + i * 9, y, 9, 1); px(ctx, flags[i % 4], nx + 120 + i * 9, y + 1, 6, 2); px(ctx, flags[i % 4], nx + 121 + i * 9, y + 3, 4, 2); }
  const seat = sprite(68, 28, (c) => { box(c, 0, 6, 68, 22, '#eac290'); px(c, '#c48f63', 4, 16, 28, 9); px(c, '#c48f63', 36, 16, 28, 9); box(c, 1, 0, 66, 12, '#f5b3bf'); drawSilk(c, 2, 1, 64, 10, '#7a4a8c'); });
  const pile = sprite(20, 20, (c) => { [['#8dbc8e', 0], ['#e58ca2', 2], ['#8d9cd6', 1], ['#efd069', 3]].forEach(([color, dx], i) => { box(c, Number(dx), 15 - i * 5, 16, 6, String(color)); px(c, '#fffaf0', Number(dx) + 12, 17 - i * 5, 3, 2); }); });
  world.things.push(
    stand(nx + 74, ny + T, SHELF), stand(nx + 236, ny + T, seat), stand(nx + 158, ny + 76, ARMCHAIR), stand(nx + 126, ny + 80, pile),
    stand(nx + 52, ny + 108, SHELF), plant(nx + 274, ny + 108, '#f392a4'), plant(nx + 104, ny + 108, '#efc269'),
  );
  block(nx + 34, ny, 80); block(nx + 202, ny, 68); block(nx + 144, ny + 64, 28); block(nx + 118, ny + 66, 16, 12); block(nx + 12, ny + 96, 80); block(nx + 272, ny + 96, 16); block(nx + 96, ny + 96, 16);
  let book = Math.floor(Math.random() * BOOKS.length);
  const read = (p: Player) => { const [title, line] = BOOKS[book++ % BOOKS.length]; play('page'); p.tell(`${title}: ${line}`); life.repeat('books', 'books', BOOKS.length); };
  spot({ x: nx + 74, y: ny + 27, label: 'Pick a book', marker: [nx + 74, ny - 60], hit: [nx + 34, ny - 58, 80, 74], use: read });
  sit('Curl up and read', nx + 158, ny + 70, [nx + 158, ny + 91], ny + 77, read);
  sit('Sit by the window', nx + 236, ny + 14, [nx + 236, ny + 27], ny + 17);
  lamp('nook', nx + 192, ny + 78);

  const { x: bx, y: by, wallTop: bw } = bedroom;
  px(ctx, '#fffaf4', bx + 126, by + 42, 100, 46); px(ctx, '#f9b7c1', bx + 129, by + 44, 94, 42); px(ctx, '#fbd0d6', bx + 132, by + 47, 88, 36);
  for (const x of [150, 176, 202]) heart(ctx, '#fffaf4', bx + x, by + 64);
  drawWindow(ctx, bx + 58, bw + 6);
  for (let i = 0; i < 28; i++) {
    const y = bw + 11 + Math.round(Math.abs(Math.sin((i / 28) * Math.PI * 4)) * 5);
    px(ctx, '#9e4d68', bx + 4 + i * 13, y, 13, 1);
    px(ctx, ['#fff1ab', '#fffaf0', '#cfe0ff'][i % 3], bx + 9 + i * 13, y + 1, 3, 4);
  }
  const bed = bx + 74;
  world.things.push(
    stand(bed, by + 58, BED), { y: by + 60, draw: (c) => c.drawImage(QUILT, bed - 26, by + 20) },
    stand(bx + 112, by + 18, NIGHTSTAND), stand(bx + 228, by + T, WARDROBE), stand(bx + 256 + 82, by + T, VANITY),
    plant(bx + 14, by + 92, '#efc269'), plant(bx + 290, by + 92, '#8d9cd6'), stand(bx + 252, by + 74, TEDDY),
    { y: by + 17.5, draw: (c) => { c.save(); c.translate(bx + 112, by - 4); c.drawImage(LAMPS[life.lit('bed') ? 1 : 0], 0, 0, 20, 18, -10, -18, 20, 18); px(c, LINE, -2, 0, 4, 2); c.restore(); } },
  );
  world.glow.push({ x: bx + 112, y: by - 12, r: 44, on: () => life.lit('bed') });
  block(bx + 48, by, 52, 58); block(bx + 104, by, 18); block(bx + 206, by, 44); block(bx + 320, by, 38);
  block(bx + 242, by + 64, 14); block(bx, by + 80, 16); block(bx + 288, by + 80, 14);
  world.bed = { x: bed, y: by + 34, z: by + 59, dir: 'down', cut: IN_BED, asleep: true, off: [bx + 122, by + 40] };
  spot({ x: bx + 122, y: by + 40, label: () => (life.sleepy ? 'Go to sleep' : 'Rest in bed'), marker: [bed, by - 10], hit: [bed - 26, by - 14, 52, 74], reach: 20, use(p) {
    if (!life.sleepy) p.tell('Sleep opens at 8 pm');
    (life.sleepy ? p.sleep : p.rest).call(p, world.bed!);
  } });
  spot({ x: bx + 136, y: by + 14, label: () => (life.lit('bed') ? 'Lamp off' : 'Lamp on'), marker: [bx + 112, by - 26], hit: [bx + 103, by - 24, 20, 40], reach: 15, use: () => { life.flip('bed'); play('soft'); } });
  spot({ x: bx + 228, y: by + 27, label: 'Change your dress', marker: [bx + 228, by - 58], hit: [bx + 206, by - 56, 44, 72], use: (p) => { play('door'); p.panel('wardrobe'); } });
  spot({ x: bx + 252, y: by + 90, label: 'Hug the bear', marker: [bx + 252, by + 38], reach: 20, use(p) { p.burst('heart', bx + 252, by + 44, 5); play('soft'); } });
  spot({ x: bx + 338, y: by + 27, label: 'Look in the mirror', marker: [bx + 338, by - 42], use(p) { p.burst('spark', bx + 338, by - 26, 7); p.tell('Cute!! <3'); play('soft'); } });

  const { x: wx, y: wy, wallTop: ww } = wash;
  drawWindow(ctx, wx + 30, ww + 8);
  px(ctx, LINE, wx + 102, ww + 22, 22, 28); px(ctx, '#f6dea9', wx + 103, ww + 23, 20, 26); px(ctx, '#d3eeee', wx + 105, ww + 25, 16, 22); px(ctx, '#ffffff', wx + 107, ww + 27, 3, 9);
  drawKrama(ctx, wx + 24, wy + 48, 44, 22);
  const tub = wx + 46;
  const rim = wy + 38;
  world.things.push(
    { y: rim - 6, draw(c) { shadow(c, tub - 28, rim, 56); c.drawImage(TUB, tub - 33, rim - 44); } },
    {
      y: rim,
      draw(c, t) {
        c.drawImage(TUB_FRONT, tub - 33, rim - 26);
        for (let i = 0; i < 7; i++) blob(c, tub - 21 + i * 7, rim - 27 - Math.round(Math.sin(t * 1.5 + i * 2)), 3, 2, i % 2 ? '#ffffff' : '#e4f3f5');
      },
    },
    stand(wx + 88, wy + T, TOILET), stand(wx + 113, wy + T, BASIN), hamper(wx + 176, wy + 60), plant(wx + 14, wy + 92, '#8d9cd6'),
  );
  block(wx + 14, wy, 64, 38); block(wx + 82, wy, 44); block(wx + 160, wy + 44, 32); block(wx, wy + 80, 16);
  spot({ x: tub, y: wy + 59, label: 'Take a bath', marker: [tub, wy - 8], hit: [tub - 33, wy - 6, 66, 44], use(p) { p.rest({ x: tub - 11, y: rim - 13, z: rim - 1, dir: 'down', cut: BATH, off: [tub, wy + 60] }); p.burst('bubble', tub, rim - 26, 14); play('splash'); life.dirty = false; } });
  const loo = wx + 88;
  let flushes = 0;
  let flushed = 0;
  let plunges = 0;
  let clogged = 0;
  let spat = 0;
  let mess: Player | null = null;
  world.things.push({ y: wy + T + 0.5, draw: (c) => { if (mess) drawMess(c, loo, wy + T); } });
  world.over.push((_, t) => {
    if (!mess) return;
    clogged ||= t;
    if (t - clogged > 3.2 || t - spat < 0.09) return;
    spat = t;
    mess.burst('poop', loo, wy - 4, 2); mess.burst('muck', loo, wy - 2, 5);
  });
  spot({
    x: loo, y: wy + 27, label: () => (mess ? 'Unclog the toilet' : 'Flush'), marker: [loo, wy - 28], hit: [wx + 76, wy - 26, 24, 42], reach: 15,
    use(p) {
      life.dirty = true;
      if (mess) {
        p.burst('muck', loo, wy, 8); play('gurgle');
        if (++plunges < 4) return;
        mess = null; flushes = 0;
        p.burst('spark', loo, wy, 20); p.tell('Good as new'); play('flush');
        return;
      }
      const now = performance.now();
      flushes = now - flushed < 6000 ? flushes + 1 : 1;
      flushed = now;
      p.burst('water', loo, wy, 6); play('flush'); life.repeat('flush', 'flush', 5);
      if (flushes < CLOG) { if (flushes > CLOG - 4) { play('gurgle'); p.burst('muck', loo, wy, (flushes - CLOG + 4) * 3); } return; }
      mess = p; plunges = 0; clogged = 0;
      play('burp'); life.secret('clog');
    },
  });
  spot({ x: wx + 113, y: wy + 27, label: 'Wash your hands', marker: [wx + 113, wy - 28], hit: [wx + 100, wy - 26, 26, 42], reach: 15, use(p) { p.burst('bubble', wx + 113, wy - 10, 8); play('water'); if (life.dirty) p.tell('Squeaky clean'); life.dirty = false; } });

  spot({ x: wx + 176, y: wy + 78, label: 'Hide in the laundry', marker: [wx + 176, wy + 20], hit: [wx + 152, wy + 24, 48, 38], use: (p) => p.hide({ x: wx + 176, y: wy + 60, z: wy + 61, dir: 'down', cut: HIDING, off: [wx + 176, wy + 78] }) });

  const { x: sx, y: sy } = studio;
  blob(ctx, sx + 150, sy + 66, 108, 26, '#efd069'); blob(ctx, sx + 150, sy + 66, 103, 23, '#f8eab5'); blob(ctx, sx + 150, sy + 66, 99, 20, '#efd069');
  for (const [x, y, color] of [[60, 52, '#e8606a'], [92, 70, '#8d9cd6'], [150, 60, '#efd069'], [204, 48, '#9aca99'], [226, 80, '#f392a4']] as const) { blob(ctx, sx + x, sy + y, 3, 1, color); px(ctx, color, sx + x + 6, sy + y + 2, 2, 1); }
  world.things.push(stand(sx + 214, sy + 84, EASEL), { y: sy + 85, draw: (c) => { if (life.s.sketch) c.drawImage(drawSketch(life.s.sketch), sx + 199, sy + 31, 30, 23); } }, stand(sx + 128, sy + 88, PAINTS), stool(sx + 170, sy + 86), plant(sx + 14, sy + 92, '#f392a4'), stand(sx + 274, sy + 92, LOTUS_JAR, 22));
  block(sx + 198, sy + 72, 32); block(sx + 104, sy + 74, 48); block(sx + 162, sy + 74, 14); block(sx, sy + 80, 16); block(sx + 272, sy + 80, 16);
  spot({ x: sx + 248, y: sy + 76, label: 'Paint something', marker: [sx + 214, sy + 20], hit: [sx + 196, sy + 22, 36, 62], use: (p) => p.panel('easel') });
  spot({ x: sx + 128, y: sy + 62, label: 'Swirl the paint water', marker: [sx + 128, sy + 48], hit: [sx + 104, sy + 56, 48, 34], reach: 18, use(p) { p.burst('spark', sx + 142, sy + 58, 8); play('water'); } });

  const { x: vx, y: vy, wallTop: vw } = visitors;
  for (let i = 0; i < DRAW.keep; i++) {
    const [at, top] = [vx + 24 + i * 41, vw + 26];
    px(ctx, LINE, at - 18, top - 2, 36, 28); px(ctx, ['#e58ca2', '#efd069', '#8d9cd6', '#9aca99'][i % 4], at - 17, top - 1, 34, 26); px(ctx, '#ece0cf', at - 16, top, 32, 24);
    world.spots.push({ x: at, y: vy + 13, hit: [at - 18, top - 2, 36, 28], label: () => (life.drawings.length ? 'Look closer' : 'Hang the first one'), marker: [at, top - 6], reach: 20, use: (p) => p.panel(life.drawings.length ? 'visitors' : 'easel') });
  }
  world.under.push((c) => life.drawings.forEach(({ ink }, i) => c.drawImage(drawSketch(ink), vx + 8 + i * 41, vw + 26)));
  for (const x of [150, 390, 630]) { drawRug(ctx, vx + x, vy + 40, 50, 'butter'); world.things.push(bench(vx + x + 60, vy + 76, x === 390 ? '#8d9cd6' : '#f392a4')); block(vx + x + 60, vy + 64, 48, 10); sit('Sit on the bench', vx + x + 84, vy + 73, [vx + x + 84, vy + 88], vy + 77); }

  const [ownX, ownTop] = [bx + 292, bw + 24];
  world.under.push((c) => {
    const print = pixels.get(life.s.prints[life.s.print]);
    if (print) hang(c, print, ownX, bw, false);
    else { px(c, '#c66b86', ownX - 18, ownTop, 36, 1); px(c, '#c66b86', ownX - 18, ownTop + 27, 36, 1); px(c, '#c66b86', ownX - 18, ownTop, 1, 28); px(c, '#c66b86', ownX + 17, ownTop, 1, 28); heart(c, '#c66b86', ownX, ownTop + 13); }
  });
  spot({ x: ownX, y: by + 13, label: () => (life.s.prints.length ? 'Change your print' : 'Hang a print'), marker: [ownX, bw + 8], hit: [ownX - 32, bw + 10, 64, 60], use: (p) => p.panel('prints') });

  data.pieces.forEach((piece, i) => {
    const place = hangers[i];
    if (!place) return;
    const [at, wallTop] = place;
    const art = pixels.get(piece.id)!;
    const hit = hang(ctx, art, at, wallTop);
    world.spots.push({ x: at, y: wallTop + WALL * T + 13, hit, label: `Look at ${piece.title}`, marker: [at, hit[1] - 4], piece, pixels: art });
    world.under.push((c, t) => life.shines(piece.id) && shine(c, hit, t + i * 0.7));
  });

  const strip = (cx: number, from: number, to: number) => drawStrip(ctx, cx, from, to);
  strip(0, (back - WALL - BACK) * T, rows * T);
  strip(COLS - 1, 0, rows * T);
  const opening = (cx: number, top: number, bottom: number) => { drawOpening(ctx, cx, top, bottom); fill(0, cx * T, (top + WALL) * T, T, 3 * T); };
  plan.forEach((rooms, i) => {
    const top = back - (i + 2) * (WALL + BACK);
    rooms.forEach((_, k) => { if (k < rooms.length - 1) opening(38 - k * 19, top, top + WALL + BACK); else strip(38 - k * 19, top * T, (top + WALL + BACK) * T); });
  });
  opening(14, back, front);
  opening(38, back, front);
  opening(19, front, rows - 1);
  opening(38, front, rows - 1);
  doorway(living.x + 240, front, 'butter', 'BEDROOM');

  frontDoor(world, ctx, '#8fc99b', '#b9e0b0');
  fill(0, mid - 16, edge, 32, T);
  return world;
}
