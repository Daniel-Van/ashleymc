import { gardenTree, pixelText, px, random, sheet, type Ctx } from './art';
import { LINE, blob, blobs, drawCritter } from './critters';
import { icon } from './items';
import { CALM, T, bench, box, heart, inView, shadow, sign, sprite, stand, upDoor, type Door, type MuseumData, type Player, type World } from './kit';
import { drawFlag } from './flag';
import { BEDS, inSoil } from './garden';
import type { Life } from './life';
import { cropRows, drawBed, drawTilled } from './soil';
import { play } from './sound';

const COLS = 100;
const MID = 22 * T;
const FENCE = 43;
const SHED = 8 * T;
const HALL = 37 * T;
const SHOP = 52 * T;
const CAFE = 62 * T;
const ROAD = 26.6 * T;
const ROWS = 36;
const TREES: [x: number, y: number, seed: number, apples: boolean][] = [
  [8.5, 24.4, 4, true], [2.2, 12.6, 9, false], [35.2, 25, 15, true], [41.6, 19.6, 22, false],
  [2.6, 23.2, 41, false], [14.5, 24.6, 12, true], [41, 23.6, 33, false], [2.2, 32, 27, false], [41.8, 32, 19, false],
  [77.5, 11.6, 6, false], [84.5, 13.6, 11, false], [92.5, 11.2, 27, false],
];

function drawLeaf(c: Ctx, door: Door, color: string, light: string, dark: string) {
  const [x, foot] = [door.x, door.y];
  const leaf = Math.round(34 - door.open * 27);
  px(c, LINE, x - 17, foot - 54, leaf, 54); px(c, color, x - 16, foot - 54, leaf - 2, 53);
  if (leaf < 14) return;
  px(c, light, x - 16, foot - 54, 2, 53); box(c, x - 11, foot - 50, leaf - 12, 16, '#f3dd90'); px(c, dark, x - 11, foot - 29, leaf - 12, 1); px(c, dark, x - 11, foot - 14, leaf - 12, 1);
  heart(c, '#f2849e', x - 17 + Math.floor(leaf / 2), foot - 22); px(c, '#efd069', x - 17 + leaf - 5, foot - 26, 2, 4);
}

function doorFrame(ctx: Ctx, x: number, foot: number) {
  px(ctx, LINE, x - 27, foot - 70, 54, 70); px(ctx, '#f6dea9', x - 26, foot - 69, 52, 69);
  px(ctx, LINE, x - 18, foot - 55, 36, 55); px(ctx, '#f3dd90', x - 17, foot - 54, 34, 54); px(ctx, '#deb284', x - 17, foot - 14, 34, 14);
}
const doorstep = (ctx: Ctx, x: number, foot: number) => { px(ctx, LINE, x - 29, foot - 3, 58, 9); px(ctx, '#cdbfca', x - 28, foot - 2, 56, 7); px(ctx, '#e5d9e1', x - 28, foot - 2, 56, 3); };

export function drawShed(ctx: Ctx, x: number, foot: number) {
  px(ctx, LINE, x - 55, foot - 76, 110, 76); px(ctx, '#e07f72', x - 54, foot - 75, 108, 74);
  for (let v = -54; v < 54; v += 9) { px(ctx, '#c9665c', x + v, foot - 75, 1, 74); px(ctx, '#ec9a8b', x + v + 1, foot - 75, 1, 74); }
  px(ctx, '#cdbfca', x - 54, foot - 9, 108, 8); px(ctx, '#e5d9e1', x - 54, foot - 9, 108, 2);
  for (let y = 0; y < 44; y++) {
    const half = y < 18 ? 24 + y * 1.6 : 53 + (y - 18) * 0.42;
    px(ctx, LINE, x - half - 1, foot - 116 + y, half * 2 + 2); px(ctx, y % 7 > 5 ? '#6b78a8' : '#8d9cd6', x - half, foot - 116 + y, half * 2);
  }
  px(ctx, LINE, x - 25, foot - 118, 50, 4); px(ctx, '#f6dea9', x - 24, foot - 117, 48, 2);
  px(ctx, LINE, x - 66, foot - 74, 132, 6); px(ctx, '#f6dea9', x - 65, foot - 73, 130, 4);
  for (const side of [-41, 41]) {
    px(ctx, LINE, x + side - 11, foot - 50, 22, 24); px(ctx, '#fffaf0', x + side - 10, foot - 49, 20, 22); px(ctx, '#f2d285', x + side - 8, foot - 47, 16, 18);
    px(ctx, '#fffaf0', x + side - 1, foot - 48, 2, 20); px(ctx, '#fffaf0', x + side - 9, foot - 39, 18, 2);
  }
  blob(ctx, x, foot - 94, 12, 12, LINE); blob(ctx, x, foot - 94, 10, 10, '#fff4d8'); ctx.drawImage(icon('frog-plant'), x - 8, foot - 103);
}

function drawShop(ctx: Ctx, x: number, foot: number) {
  px(ctx, LINE, x - 65, foot - 94, 130, 94); px(ctx, '#f4e6fb', x - 64, foot - 93, 128, 92);
  for (let y = foot - 86; y < foot - 10; y += 11) px(ctx, '#e0cbef', x - 64, y, 128, 1);
  px(ctx, '#b48ad8', x - 64, foot - 11, 128, 10); px(ctx, '#cbaae6', x - 64, foot - 11, 128, 2);
  px(ctx, LINE, x - 69, foot - 112, 138, 20); px(ctx, '#b48ad8', x - 68, foot - 111, 136, 18); px(ctx, '#d3b6ec', x - 68, foot - 111, 136, 3);
  px(ctx, LINE, x - 72, foot - 95, 144, 5); px(ctx, '#f6dea9', x - 71, foot - 94, 142, 3);
  const goods = [['ribbon', 'pearls'], ['crown', 'frogkey']];
  [-45, 45].forEach((side, i) => {
    px(ctx, LINE, x + side - 17, foot - 60, 34, 40); px(ctx, '#fffaf0', x + side - 16, foot - 59, 32, 38); px(ctx, '#cfe9ee', x + side - 14, foot - 57, 28, 34); px(ctx, '#e6f6f7', x + side - 14, foot - 57, 8, 34);
    px(ctx, LINE, x + side - 14, foot - 30, 28, 2); px(ctx, '#f392a4', x + side - 14, foot - 28, 28, 5);
    ctx.drawImage(icon(goods[i][0]), 0, 0, 17, 17, x + side - 14, foot - 46, 15, 15); ctx.drawImage(icon(goods[i][1]), 0, 0, 17, 17, x + side, foot - 46, 14, 14);
    for (let k = 0; k < 5; k++) { blob(ctx, x + side - 16 + k * 8, foot - 62, 4, 4, LINE); blob(ctx, x + side - 16 + k * 8, foot - 63, 3, 4, k % 2 ? '#fffaf0' : '#f2849e'); }
    px(ctx, LINE, x + side - 21, foot - 72, 42, 8); for (let k = 0; k < 5; k++) px(ctx, k % 2 ? '#fffaf0' : '#f2849e', x + side - 20 + k * 8, foot - 71, 8, 7);
  });
}

function drawCafe(ctx: Ctx, x: number, foot: number) {
  px(ctx, LINE, x - 71, foot - 98, 142, 98); px(ctx, '#fbe9dc', x - 70, foot - 97, 140, 96);
  for (let y = foot - 90, r = 0; y < foot - 10; y += 8, r++) for (let v = -70 + (r % 2) * 10; v < 66; v += 20) { px(ctx, '#efcfbd', x + v, y, Math.min(18, 69 - v), 1); px(ctx, '#efcfbd', x + v, y, 1, 8); }
  px(ctx, '#8d4a55', x - 70, foot - 11, 140, 10); px(ctx, '#a9606b', x - 70, foot - 11, 140, 2);
  px(ctx, LINE, x - 75, foot - 116, 150, 20); px(ctx, '#c9566f', x - 74, foot - 115, 148, 18); px(ctx, '#e07f92', x - 74, foot - 115, 148, 3);
  px(ctx, LINE, x - 78, foot - 99, 156, 5); px(ctx, '#f6dea9', x - 77, foot - 98, 154, 3);
  for (const side of [-48, 48]) {
    px(ctx, LINE, x + side - 19, foot - 62, 38, 42); px(ctx, '#fffaf0', x + side - 18, foot - 61, 36, 40); px(ctx, '#f7dc9c', x + side - 16, foot - 59, 32, 36); px(ctx, '#fdeec4', x + side - 16, foot - 59, 32, 8);
    px(ctx, LINE, x + side - 16, foot - 33, 32, 2); px(ctx, '#a9744f', x + side - 16, foot - 31, 32, 8);
    for (const [k, id] of (side < 0 ? ['latte', 'croissant'] : ['cheesecake', 'rosematcha']).entries()) ctx.drawImage(icon(id), 0, 0, 17, 17, x + side - 15 + k * 15, foot - 47, 15, 15);
    px(ctx, LINE, x + side - 22, foot - 74, 44, 10); for (let k = 0; k < 7; k++) px(ctx, k % 2 ? '#fffaf0' : '#c9566f', x + side - 21 + k * 6, foot - 73, 6, 8);
  }
}

function drawHall(ctx: Ctx, x: number, foot: number) {
  const top = foot - 104;
  px(ctx, LINE, x - 77, top, 154, 104); px(ctx, '#a33a5c', x - 76, top + 1, 152, 102);
  for (let v = -76; v < 76; v += 19) { px(ctx, '#b84c6d', x + v, top + 1, 9, 102); px(ctx, '#8c2f50', x + v + 18, top + 1, 1, 102); }
  px(ctx, '#5f1d33', x - 76, foot - 11, 152, 10); px(ctx, '#7d2b46', x - 76, foot - 11, 152, 2);
  for (const side of [-70, -34, 34, 70]) {
    px(ctx, LINE, x + side - 6, top + 18, 12, 86); px(ctx, '#efc04a', x + side - 5, top + 18, 10, 85); px(ctx, '#fff0a8', x + side - 4, top + 18, 2, 85); px(ctx, '#c98a22', x + side + 3, top + 18, 2, 85);
    px(ctx, LINE, x + side - 8, top + 18, 16, 6); px(ctx, '#ffe28a', x + side - 7, top + 19, 14, 4); px(ctx, LINE, x + side - 8, foot - 9, 16, 9); px(ctx, '#ffe28a', x + side - 7, foot - 8, 14, 7);
  }
  for (const [side, tone] of [[-52, '#304b86'], [52, '#2f6852']] as const) {
    px(ctx, LINE, x + side - 11, foot - 66, 22, 46); px(ctx, '#2d1a26', x + side - 10, foot - 65, 20, 44); px(ctx, '#fff1ab', x + side - 10, foot - 65, 20, 3);
    px(ctx, LINE, x + side - 8, foot - 58, 16, 27); px(ctx, tone, x + side - 7, foot - 57, 14, 25); px(ctx, '#efc04a', x + side - 7, foot - 57, 14, 3); px(ctx, '#efc04a', x + side - 7, foot - 35, 14, 3); heart(ctx, '#ffe28a', x + side, foot - 45);
    px(ctx, '#efc04a', x + side - 10, foot - 28, 20, 7);
  }
  px(ctx, LINE, x - 82, top - 12, 164, 32); px(ctx, '#efc04a', x - 81, top - 11, 162, 30); px(ctx, '#fff0a8', x - 81, top - 11, 162, 2); px(ctx, '#c98a22', x - 81, top + 17, 162, 2);
  px(ctx, LINE, x - 74, top - 6, 148, 20); px(ctx, '#4a2436', x - 73, top - 5, 146, 18);
  ctx.save(); ctx.translate(x, top - 3); ctx.scale(2, 2); pixelText(ctx, 'CRATES', 0, 0, '#ffe28a'); ctx.restore();
  px(ctx, LINE, x - 46, top - 18, 92, 7); px(ctx, '#f6dea9', x - 45, top - 17, 90, 5);
}
const BIG_CRATE = sprite(66, 58, (c) => {
  box(c, 1, 14, 64, 44, '#d9a066');
  for (let i = 0; i < 4; i++) { px(c, '#ecbf88', 2, 15 + i * 11, 62, 1); if (i) px(c, '#a87245', 2, 14 + i * 11, 62, 1); }
  for (const x of [2, 55]) { px(c, '#c48850', x, 15, 9, 42); px(c, '#ecbf88', x, 15, 1, 42); px(c, '#8f5f3e', x + 8, 15, 1, 42); }
  box(c, 0, 9, 66, 8, '#e3ad72'); px(c, '#b5425c', 30, 10, 6, 47); px(c, '#e07f92', 30, 10, 2, 47);
  for (const x of [22, 44]) { blob(c, x, 6, 9, 5, LINE); blob(c, x, 6, 8, 4, '#d6566d'); blob(c, x, 6, 4, 2, '#a33a5c'); }
  box(c, 28, 2, 10, 9, '#e8566d'); px(c, '#fff4d8', 21, 26, 24, 19); heart(c, '#d6566d', 33, 35);
});

export function buildYard(data: MuseumData, life: Life, walker: { x: number; y: number }): World {
  const wide = COLS * T;
  const mid = MID;
  const foot = 11 * T;
  const [base, ctx] = sheet(wide, ROWS * T);
  const rand = random(8);
  const world: World = {
    name: 'garden', cols: COLS, rows: ROWS, solid: new Uint8Array(COLS * ROWS), base, under: [], things: [], spots: [], over: [], glow: [], zones: [],
    start: [mid, 14.4 * T],
    doors: [upDoor('inside', mid, foot), upDoor('farm', SHED, foot), upDoor('shop', SHOP, foot), upDoor('cafe', CAFE, foot), upDoor('dock', HALL, foot)],
    soil: inSoil,
  };
  const block = (cx: number, cy: number, w = 1, h = 1) => {
    for (let y = Math.floor(cy); y < cy + h; y++) for (let x = Math.floor(cx); x < cx + w; x++) world.solid[y * COLS + x] = 1;
  };

  px(ctx, '#9dca86', 0, 0, wide, ROWS * T);
  for (let i = 0; i < 5400; i++) {
    const x = rand() * wide;
    const y = rand() * ROWS * T;
    const c = rand() > 0.5 ? '#add692' : '#8ebd7c';
    px(ctx, c, x, y, 1, 3); px(ctx, c, x + 2, y + 1, 1, 2);
  }
  const path = (inside: (x: number, y: number, grow: number) => boolean) => {
    for (const [grow, color] of [[1.5, '#cb9d7b'], [0, '#eeca95']] as const)
      for (let y = foot - 8; y < ROWS * T; y++) for (let x = 0; x < wide; x++) if (inside(x, y, grow)) px(ctx, color, x, y);
  };
  const wave = (v: number) => Math.sin(v / 7) * 1.5 + Math.sin(v / 3) * 0.8;
  const cross = 20.6 * T;
  const paved = (x: number, y: number, g: number) =>
    (Math.abs(x - mid) < 21 + wave(y) + g && y < 34.4 * T) || (x > 5 * T - g + ((y - cross) / 4) ** 2 && x < 34 * T + g - ((y - cross) / 4) ** 2 && Math.abs(y - cross) < 13 + wave(x) + g) || (x > mid && x < 97.5 * T && Math.abs(y - ROAD) < 13 + wave(x) + g) || (x > SHED - 14 && x < CAFE + 60 - ((y - 12.3 * T) / 3) ** 2 + g && Math.abs(y - 12.3 * T) < 9 + wave(x) + g);
  path(paved);
  for (let i = 0; i < 900; i++) {
    const x = rand() * wide;
    const y = foot + rand() * 23 * T;
    if (paved(x, y, -5)) px(ctx, rand() > 0.5 ? '#e0b684' : '#f6d8a3', x, y, 3, 2);
  }

  const pond = [36 * T, 17 * T];
  const wobble = (y: number) => Math.sin(y / 4) * 2;
  for (let y = -32; y <= 32; y++) px(ctx, '#e8cd92', pond[0] - 65 * Math.sqrt(1 - (y / 33) ** 2) - wobble(y), pond[1] + y, 130 * Math.sqrt(1 - (y / 33) ** 2) + wobble(y) * 2);
  for (let y = -28; y <= 28; y++) px(ctx, y < -21 ? '#78b6c5' : '#8acad2', pond[0] - 60 * Math.sqrt(1 - (y / 29) ** 2) - wobble(y), pond[1] + y, 120 * Math.sqrt(1 - (y / 29) ** 2) + wobble(y) * 2);
  for (const [x, y] of [[-30, 6], [16, 13], [30, -10]]) {
    px(ctx, '#669e70', pond[0] + x, pond[1] + y, 13, 7); px(ctx, '#86bc7c', pond[0] + x + 1, pond[1] + y, 11, 5);
  }
  block(33, 15, 6, 4); block(32, 16, 8, 2);
  world.under.push((c, t) => {
    for (let i = 0; i < 7; i++) if (Math.sin(t * 1.4 + i * 1.7) > 0) px(c, '#b6e3e2', pond[0] - 42 + ((i * 29) % 80), pond[1] - 16 + ((i * 17) % 34), 7, 1);
    const swim = Math.sin(t * 0.35) * 26;
    c.save(); c.beginPath(); c.rect(pond[0] - 60, pond[1] - 50, 120, 52); c.clip();
    drawCritter(c, 'duck', Math.round(pond[0] + swim), Math.round(pond[1] + 8 + Math.sin(t * 2)), Math.cos(t * 0.35) > 0 ? 'right' : 'left', 0, 0, t % 3.7 < 0.13);
    c.restore();
    px(c, '#b6e3e2', pond[0] + swim - 11, pond[1] + 2, 22, 1); px(c, '#d5f0ee', pond[0] + swim - 8, pond[1] + 1, 16, 1);
  });
  const dip = (p: Player, x: number, y: number) => { life.fill(); play('fill'); p.burst('water', x, y, 10); p.pop('can', [x, y]); };
  for (const [x, y, dx, dy] of [[31.3, 17, 14, 0], [40.7, 17, -14, 0], [36, 19.7, 0, -16], [36, 14.6, 0, 14]])
    world.spots.push({ x: x * T, y: y * T, hit: [pond[0] - 62, pond[1] - 28, 124, 56], label: 'Fill the can', marker: [x * T + dx, y * T + dy - 10], reach: 30, use: (p) => dip(p, x * T + dx, y * T + dy) });

  for (const bed of BEDS) drawBed(ctx, bed, rand);
  world.under.push((c) => drawTilled(c, life.field));
  for (const bed of BEDS) world.things.push(...cropRows(bed, () => life.field, walker));
  const scarecrow = sprite(34, 46, (c) => {
    px(c, LINE, 15, 18, 4, 28); px(c, '#c48f63', 16, 18, 2, 27); px(c, LINE, 2, 21, 30, 4); px(c, '#c48f63', 3, 22, 28, 2);
    box(c, 7, 19, 20, 15, '#8d9cd6'); for (const [x, y] of [[10, 23], [19, 28]]) box(c, x, y, 6, 5, '#f392a4');
    for (const x of [3, 28]) px(c, '#efd069', x, 20, 3, 6);
    blobs(c, [[17, 12, 7, 6, '#f7e0b2']]); px(c, LINE, 13, 11, 2, 3); px(c, LINE, 19, 11, 2, 3); px(c, '#f28497', 11, 14, 2, 1); px(c, '#f28497', 21, 14, 2, 1); px(c, LINE, 16, 15, 3, 1);
    px(c, LINE, 6, 5, 23, 4); px(c, '#dba878', 7, 6, 21, 2); px(c, LINE, 11, 0, 13, 6); px(c, '#dba878', 12, 1, 11, 5); px(c, '#e8606a', 12, 4, 11, 1);
  });
  world.things.push(stand(12.9 * T, 14.4 * T, scarecrow, 14));
  block(12, 13);
  world.spots.push({
    x: 12.9 * T, y: 14.4 * T + 12, hit: [12.4 * T, 11.6 * T, 24, 44], label: 'Say hi to the scarecrow', marker: [12.9 * T, 11.2 * T], reach: 18,
    use(p) { play('soft'); p.tell(['...', '...', 'Hi.'][Math.min(2, life.s.tally.scarecrow ?? 0)]); life.repeat('scarecrow', 'scarecrow', 3); },
  });
  const barrel = sprite(26, 30, (c) => { box(c, 1, 3, 24, 27, '#c48f63'); for (const x of [7, 13, 19]) px(c, '#a9744f', x, 6, 1, 23); for (const y of [11, 23]) { px(c, LINE, 0, y, 26, 3); px(c, '#b9c4d8', 1, y + 1, 24, 1); } blobs(c, [[13, 4, 10, 3, '#8acad2']]); px(c, '#b6e3e2', 8, 3, 7, 1); });
  for (const [bx, by] of [[24.5, 28], [59, 24.9], [72, 24.9], [85, 24.9]]) {
    const [tubX, tubY] = [bx * T, by * T];
    world.things.push(stand(tubX, tubY, barrel));
    block(bx - 0.4, by - 0.9, 0.8, 0.8);
    world.spots.push({ x: tubX, y: tubY + 13, hit: [tubX - 13, tubY - 30, 26, 32], label: 'Fill the can', marker: [tubX, tubY - 32], reach: 26, use: (p) => dip(p, tubX, tubY - 24) });
  }

  const left = mid - 136;
  const right = mid + 136;
  for (let x = 4; x < wide; x += 25) {
    blobs(ctx, [[x + 10, 5.4 * T, 13, 11, '#74ad74']]); blob(ctx, x + 8, 5.4 * T - 4, 8, 5, '#8fc488'); px(ctx, '#b6dd90', x + 4, 5.4 * T - 7, 4, 1);
  }
  px(ctx, '#74ad74', 0, 0, wide, 5 * T);
  for (let i = 0; i < 260; i++) { const x = rand() * wide; px(ctx, rand() > 0.5 ? '#8fc488' : '#669e70', x, rand() * 5 * T, 4, 2); }

  px(ctx, LINE, left - 1, 84, 274, foot - 84);
  px(ctx, '#f8e6c6', left, 85, 272, foot - 86);
  for (let y = 98; y < foot - 12; y += 11) px(ctx, '#ecd3ac', left, y, 272, 1);
  px(ctx, '#cdbfca', left, foot - 13, 272, 12);
  for (let x = left; x < right; x += 17) { px(ctx, '#e5d9e1', x + 1, foot - 12, 15, 4); px(ctx, '#a998ab', x + 16, foot - 13, 1, 12); }
  for (const x of [left, right - 7]) { px(ctx, LINE, x - 1, 84, 9, foot - 84); px(ctx, '#e8b981', x, 85, 7, foot - 86); px(ctx, '#f6d3a0', x + 1, 85, 2, foot - 86); }

  for (let y = 12; y < 100; y++) {
    const half = 104 + (y - 12) * 0.5;
    px(ctx, LINE, mid - half - 1, y, half * 2 + 2);
    px(ctx, '#e58ca2', mid - half, y, half * 2);
  }
  for (let row = 0; row < 11; row++) {
    const y = 13 + row * 8;
    const half = 103 + row * 4;
    for (let x = -half + (row % 2 ? 0 : 7); x < half - 13; x += 14) {
      px(ctx, '#f0a5b6', mid + x + 1, y, 11, 5); px(ctx, '#f7bcc8', mid + x + 2, y, 8, 1); px(ctx, '#c96f88', mid + x, y + 6, 13, 1); px(ctx, '#c96f88', mid + x + 12, y, 1, 6);
    }
  }
  px(ctx, LINE, mid - 107, 9, 214, 6); px(ctx, '#f6dea9', mid - 106, 10, 212, 4);
  px(ctx, LINE, left + 58, 3, 26, 34); px(ctx, '#e49078', left + 59, 6, 24, 30); px(ctx, LINE, left + 55, 1, 32, 8); px(ctx, '#f6dea9', left + 56, 2, 30, 6);
  for (let y = 12; y < 34; y += 7) for (let x = y % 14 > 6 ? 0 : 6; x < 22; x += 12) px(ctx, '#f3a489', left + 60 + x, y, Math.min(9, 22 - x), 5);
  px(ctx, LINE, mid - 150, 99, 300, 7); px(ctx, '#f6dea9', mid - 149, 100, 298, 4); px(ctx, '#d6b898', mid - 149, 104, 298, 1);

  for (const wx of [mid - 72, mid + 72]) {
    for (let y = 0; y < 22; y++) px(ctx, LINE, wx - 4 - y, 30 + y, 9 + y * 2);
    for (let y = 2; y < 21; y++) px(ctx, '#f6dea9', wx - 2 - y, 31 + y, 5 + y * 2);
    px(ctx, LINE, wx - 19, 52, 39, 28); px(ctx, '#f8e6c6', wx - 18, 52, 37, 27);
    blob(ctx, wx, 62, 11, 11, LINE); blob(ctx, wx, 62, 9, 9, '#f2d285'); px(ctx, '#fffaf0', wx - 9, 62, 19, 1); px(ctx, '#fffaf0', wx, 53, 1, 19); px(ctx, '#fbe7ad', wx - 6, 56, 4, 4);
    world.glow.push({ x: wx, y: 62, r: 30, on: () => true });
  }
  for (const wx of [mid - 100, mid - 56, mid + 56, mid + 100]) {
    const wy = 116;
    for (const x of [wx - 24, wx + 16]) { box(ctx, x, wy - 2, 9, 34, '#8fc99b'); for (let y = wy + 2; y < wy + 28; y += 5) px(ctx, '#6aa878', x + 2, y, 5, 1); }
    px(ctx, LINE, wx - 16, wy - 2, 33, 34); px(ctx, '#fffaf0', wx - 15, wy - 1, 31, 32); px(ctx, '#f2d285', wx - 13, wy + 1, 27, 28); px(ctx, '#fbe7ad', wx - 13, wy + 1, 27, 8);
    px(ctx, '#fffaf0', wx, wy, 1, 30); px(ctx, '#fffaf0', wx - 14, wy + 14, 29, 1);
    for (let i = 0; i < 7; i++) { px(ctx, '#f9c8d1', wx - 13, wy + 1 + i, 9 - i, 1); px(ctx, '#f9c8d1', wx + 5 + i, wy + 1 + i, 9 - i, 1); }
    box(ctx, wx - 19, wy + 33, 39, 9, '#c48f63');
    for (let i = 0; i < 9; i++) { px(ctx, '#6fae6b', wx - 17 + i * 4, wy + 29, 3, 5); px(ctx, ['#f2849e', '#fff4d0', '#efd069'][i % 3], wx - 17 + i * 4, wy + 26 + (i % 2) * 2, 3, 3); }
    world.glow.push({ x: wx, y: wy + 14, r: 34, on: () => true });
  }

  doorFrame(ctx, mid, foot);
  drawShed(ctx, SHED, foot); doorFrame(ctx, SHED, foot); doorstep(ctx, SHED, foot);
  drawHall(ctx, HALL, foot); doorFrame(ctx, HALL, foot); doorstep(ctx, HALL, foot);
  drawShop(ctx, SHOP, foot); doorFrame(ctx, SHOP, foot); doorstep(ctx, SHOP, foot);
  drawCafe(ctx, CAFE, foot); doorFrame(ctx, CAFE, foot); doorstep(ctx, CAFE, foot);
  sign(ctx, 'CAFE', CAFE, foot - 114);
  sign(ctx, 'MY FARM', SHED, foot - 73);
  sign(ctx, 'GIFT SHOP', SHOP, foot - 110);
  sign(ctx, data.name.length <= 12 ? data.name : 'HOME', mid, 105);
  const [house, shed, shop, cafe, hall] = world.doors;
  world.things.push({ y: 0, draw(c) { drawLeaf(c, house, '#8fc99b', '#b9e0b0', '#6aa878'); drawLeaf(c, shed, '#c48f63', '#eac290', '#a9744f'); drawLeaf(c, shop, '#b48ad8', '#d9c2f0', '#8f68b5'); drawLeaf(c, cafe, '#c9566f', '#eb8a9b', '#a33f56'); drawLeaf(c, hall, '#8c3049', '#c9566f', '#5f1d33'); } });
  world.over.push((c, t) => { if (!life.tale.news) return; const y = foot - 128 - Math.round(Math.abs(Math.sin(t * 3)) * 3); px(c, LINE, CAFE - 7, y - 12, 15, 15); px(c, '#f7d154', CAFE - 6, y - 11, 13, 13); px(c, LINE, CAFE - 1, y + 3, 3, 2); px(c, '#7a1f45', CAFE - 1, y - 9, 3, 6); px(c, '#7a1f45', CAFE - 1, y - 1, 3, 2); });
  for (let y = foot + 6; y < foot + 26; y++) { px(ctx, '#efc04a', HALL - 17, y, 34); px(ctx, y % 4 ? '#b5425c' : '#a33a5c', HALL - 15, y, 30); }
  doorstep(ctx, mid, foot);
  world.things.push({
    y: 1,
    draw(c, t) {
      if (!inView(HALL - 90, 0, 180, foot)) return;
      const time = CALM.matches ? 0 : t;
      const hop = time % 3 < 0.5 ? Math.round(Math.abs(Math.sin(time * 12)) * 3) : 0;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + time * 0.25;
        c.fillStyle = `rgb(255 214 110 / ${i % 2 ? 0.1 : 0.16})`;
        c.beginPath(); c.moveTo(HALL, 28); c.lineTo(HALL + Math.cos(a) * 74, 28 + Math.sin(a) * 74); c.lineTo(HALL + Math.cos(a + 0.3) * 74, 28 + Math.sin(a + 0.3) * 74); c.fill();
      }
      c.restore();
      c.drawImage(BIG_CRATE, HALL - 33, foot - 121 - 57 - hop);
      for (let i = 0; i < 40; i++) {
        const [bx, by] = i < 20 ? [HALL - 78 + i * 8.1, foot - 114] : [HALL - 78 + (i - 20) * 8.1, foot - 90];
        px(c, (Math.floor(time * 2.5) + i) % 2 ? '#fffbe0' : '#e8566d', bx, by, 2, 2);
      }
      for (let i = 0; i < 8; i++) { const k = (time * 0.4 + i / 8) % 1; const [sx, sy] = [HALL + Math.sin(i * 2.4) * 70, foot - 20 - k * 120]; const s = k < 0.5 ? 2 : 1; px(c, '#fff1ab', sx, sy - s, 1, s * 2 + 1); px(c, '#fff1ab', sx - s, sy, s * 2 + 1, 1); }
    },
  });
  world.glow.push({ x: HALL, y: foot - 90, r: 90, on: () => true }, { x: HALL, y: foot - 30, r: 70, on: () => true });
  world.glow.push(...[-41, 41].map((x) => ({ x: SHED + x, y: foot - 38, r: 26, on: () => true })), ...[-45, 45].map((x) => ({ x: SHOP + x, y: foot - 40, r: 34, on: () => true })), ...[-48, 48].map((x) => ({ x: CAFE + x, y: foot - 42, r: 38, on: () => true })));
  world.over.push((c, t) => {
    if (!life.unlooked.length) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { c.fillStyle = `rgb(255 205 90 / ${0.07 + Math.sin(t * 2 + i) * 0.025})`; const w = 44 + i * 12; c.fillRect(mid - w / 2, foot - 52 + i * 9, w, 60 - i * 5); }
    c.restore();
    for (let i = 0; i < 9; i++) { const rise = (t * 0.35 + i / 9) % 1; const [x, y] = [mid + Math.sin(i * 2.4) * 34, foot + 8 - rise * 64]; const s = rise < 0.5 ? 2 : 1; px(c, '#fff1ab', x, y - s, 1, s * 2 + 1); px(c, '#fff1ab', x - s, y, s * 2 + 1, 1); }
  });
  world.over.push((c, t) => {
    for (let i = 0; i < 4; i++) {
      const rise = (t * 7 + i * 9) % 36;
      c.fillStyle = `rgb(255 255 255 / ${0.5 * (1 - rise / 36)})`;
      const r = 3 + rise / 9;
      c.fillRect(Math.round(left + 68 + Math.sin(t + i) * 3 + rise * 0.4), Math.round(-rise), Math.round(r * 2), Math.round(r * 1.5));
    }
    if (!life.s.owned.includes('lights')) return;
    for (let i = 0; i < 25; i++) {
      const x = Math.round(mid - 146 + i * 12.2);
      if (Math.abs(x - mid) < 34) continue;
      const y = 107 + Math.round(Math.abs(Math.sin((i / 24) * Math.PI * 4)) * 6);
      px(c, LINE, x - 6, y - 1, 12, 1);
      const bright = Math.sin(t * 2 + i * 2.1) > -0.3;
      px(c, bright ? ['#ffd1da', '#fff1ab', '#cfe0ff'][i % 3] : '#c9a9ae', x, y, 3, 4);
    }
  });
  for (let i = 0; i < 4; i++) world.glow.push({ x: mid - 108 + i * 72, y: 110, r: 26, on: () => life.s.owned.includes('lights') });
  block(0, 0, COLS, 6); block(13, 0, 18, 11); block(4, 6, 8, 5); block(32, 6, 10, 5); block(47, 6, 10, 5); block(57, 6, 10, 5);
  for (const { x } of world.doors) for (const cx of [x / T - 1, x / T]) world.solid[10 * COLS + cx] = 0;

  for (const [x, y] of [[left + 14, foot + 6], [mid - 42, foot + 8], [mid + 42, foot + 8], [right - 14, foot + 6]]) {
    blobs(ctx, [[x, y, 15, 8, '#74ad74']]); blob(ctx, x - 2, y - 3, 10, 4, '#8fc488');
    for (let i = 0; i < 7; i++) { const fx = x - 12 + rand() * 22; const fy = y - 6 + rand() * 9; px(ctx, ['#f2849e', '#fff4d0', '#c3b5ea'][i % 3], fx, fy, 3, 3); px(ctx, '#efd069', fx + 1, fy + 1); }
    block(x / T - 0.7, 11, 1);
  }
  for (let i = 0; i < 330; i++) {
    const x = rand() * wide;
    const y = 11.6 * T + rand() * 23 * T;
    if (paved(x, y, 6) || [-14, 0, 14].some((d) => inSoil((x + d) / T, y / T) || inSoil(x / T, (y + d) / T) || inSoil((x + d) / T, (y + d) / T)) || Math.hypot((x - pond[0]) / 70, (y - pond[1]) / 38) < 1) continue;
    const c = ['#f2849e', '#f8eab5', '#efd069', '#9399d8'][Math.floor(rand() * 4)];
    px(ctx, '#7fb279', x + 1, y + 2, 1, 3); px(ctx, c, x, y, 3, 1); px(ctx, c, x + 1, y - 1, 1, 3); px(ctx, '#b78826', x + 1, y);
  }

  TREES.forEach(([tx, ty, seed, apples], i) => {
    const [x, y] = [tx * T, ty * T];
    const tree = gardenTree(seed);
    let shaken = -9;
    let now = 0;
    world.things.push({
      y,
      draw(c, t) {
        now = t;
        const shake = t - shaken < 0.5 ? Math.round(Math.sin((t - shaken) * 40) * 1.6) : 0;
        c.fillStyle = 'rgb(20 40 20 / .24)'; c.fillRect(x - 22, y - 5, 44, 8); c.fillRect(x - 16, y - 7, 32, 12);
        c.drawImage(tree, x - 32 + shake, y - 78);
        if (apples && life.daily(`tree${i}`)) for (const [ax, ay] of [[-16, -46], [6, -58], [15, -38]]) c.drawImage(icon('apple'), 0, 0, 17, 17, x + ax + shake, y + ay, 11, 11);
      },
    });
    block(tx - 0.45, ty - 0.6, 0.9, 0.6);
    if (!apples) return;
    world.spots.push({
      x, y: y + 16, hit: [x - 24, y - 74, 48, 76], label: 'Shake the tree', marker: [x, y - 80], reach: 26,
      use(p) {
        shaken = now; play('dig'); p.burst('leaf', x, y - 46, 10);
        if (life.gather(`tree${i}`, 'apple')) { life.give('apple'); p.pop('apple', [x, y - 40]); } else p.tell('More apples tomorrow');
      },
    });
  });

  const [nestX, nestY] = [29.4 * T, 14 * T];
  const nest = sprite(30, 16, (c) => { blobs(c, [[15, 9, 12, 5, '#e3bd74']]); blob(c, 15, 7, 9, 3, '#a97f4c'); for (let i = 0; i < 9; i++) px(c, '#f5dc9c', 3 + i * 3, 8 + (i % 3) * 2, 3, 1); });
  world.things.push({ y: nestY, draw(c) { shadow(c, nestX - 13, nestY, 26); c.drawImage(nest, nestX - 15, nestY - 15); if (life.daily('egg')) c.drawImage(icon('egg'), 0, 0, 17, 17, nestX - 6, nestY - 17, 12, 12); } });
  block(29, 13);
  world.spots.push({
    x: nestX, y: nestY + 11, hit: [nestX - 16, nestY - 18, 32, 22], label: () => (life.daily('egg') ? 'Take the egg' : 'Look in the nest'), marker: [nestX, nestY - 20],
    use(p) { if (life.gather('egg', 'egg')) { p.pop('egg', [nestX, nestY - 8]); play('pick'); } else p.tell('More eggs tomorrow'); },
  });

  const [shopX, shopY] = [29.5 * T, 24.6 * T];
  const stall = sprite(76, 60, (c) => {
    for (const x of [3, 69]) { px(c, LINE, x, 14, 5, 46); px(c, '#c48f63', x + 1, 14, 3, 45); }
    px(c, LINE, 2, 38, 72, 21); px(c, '#eac290', 3, 39, 70, 5); px(c, '#c48f63', 3, 44, 70, 14); for (let x = 12; x < 70; x += 12) px(c, '#a9744f', x, 45, 1, 13);
    for (let i = 0; i < 6; i++) { px(c, LINE, i * 12.6, 2, 14, 17); px(c, i % 2 ? '#fffaf0' : '#f2849e', i * 12.6 + 1, 3, 12, 13); px(c, i % 2 ? '#fffaf0' : '#f2849e', i * 12.6 + 3, 15, 8, 3); }
    px(c, LINE, 0, 0, 76, 4); px(c, '#f6dea9', 1, 1, 74, 2);
    c.drawImage(icon('carrot'), 8, 28, 14, 14); c.drawImage(icon('strawberry'), 23, 29, 13, 13); c.drawImage(icon('tulip'), 50, 27, 14, 14);
  });
  world.things.push(
    { y: shopY - 6, draw: (c, t) => drawCritter(c, 'bunny', shopX, shopY - 20, 'down', Math.sin(t * 2.2) > 0.75 ? -1 : 0, 0, t % 3.7 < 0.13) },
    { y: shopY, draw(c) { shadow(c, shopX - 38, shopY, 76); c.drawImage(stall, shopX - 38, shopY - 60); } },
  );
  block(27, 23, 5, 1); block(27, 24, 5, 1);
  world.spots.push({ x: shopX, y: shopY + 16, hit: [shopX - 38, shopY - 62, 76, 64], label: 'Shop', marker: [shopX, shopY - 64], reach: 34, use: (p) => p.panel('shop') });
  world.spots.push({ x: shopX, y: shopY - 34, hit: [0, 0, 0, 0], label: 'Shop', marker: [shopX, shopY - 64], reach: 30, use: (p) => p.panel('shop') });

  const [rugX, rugY] = [17 * T, 16.6 * T];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) px(ctx, (x + y) % 2 ? '#fffaf0' : '#f6a7b4', rugX - 35 + x * 10, rugY - 22 + y * 9, 10, 9);
  px(ctx, LINE, rugX - 36, rugY - 23, 72, 1); px(ctx, LINE, rugX - 36, rugY + 23, 72, 1); px(ctx, LINE, rugX - 36, rugY - 23, 1, 47); px(ctx, LINE, rugX + 35, rugY - 23, 1, 47);
  const hamper = sprite(24, 26, (c) => { for (let i = 0; i < 18; i++) px(c, LINE, 3 + i, 9 - Math.round(Math.sin((i / 17) * Math.PI) * 8), 2, 3); box(c, 0, 10, 24, 16, '#dba878'); px(c, '#c48f63', 2, 17, 20, 1); px(c, '#fffaf0', 4, 8, 14, 5); px(c, '#e8606a', 6, 9, 3, 3); for (let x = 3; x < 22; x += 4) px(c, '#b98256', x, 20, 2, 3); });
  world.things.push(stand(rugX + 22, rugY - 4, hamper));
  block(18, 15);
  world.spots.push({ x: rugX - 8, y: rugY + 18, hit: [rugX - 36, rugY - 23, 72, 46], label: 'Have a picnic', marker: [rugX - 8, rugY - 30], reach: 22, use(p) { p.rest({ x: rugX - 8, y: rugY + 6, z: rugY + 7, dir: 'down', cut: 36, off: [rugX - 8, rugY + 16] }); play('soft'); } });

  const [poleX, poleY] = [17.2 * T, 14.8 * T];
  world.things.push({ y: poleY, draw(c, t) { drawFlag(c, poleX, poleY, t); } });
  block(17, 14);

  const seat = [37.2 * T, 21.4 * T];
  world.things.push(bench(seat[0] - 24, seat[1], '#9aca99'));
  block(35.8, 20.6, 3, 0.4);
  world.spots.push({ x: seat[0], y: seat[1] + 11, hit: [seat[0] - 24, seat[1] - 16, 48, 18], label: 'Sit by the pond', marker: [seat[0], seat[1] - 34], reach: 26, use(p) { p.rest({ x: seat[0], y: seat[1] - 3, z: seat[1] + 1, dir: 'down', cut: 36, off: [seat[0], seat[1] + 12] }); if (life.night > 0.6) life.secret('fireflies'); } });

  const mail = [25.6 * T, 13 * T];
  world.things.push({
    y: mail[1],
    draw(c) {
      px(c, LINE, mail[0] - 2, mail[1] - 14, 5, 15); px(c, '#b68868', mail[0] - 1, mail[1] - 14, 3, 14);
      px(c, LINE, mail[0] - 9, mail[1] - 25, 19, 13); px(c, '#f2849e', mail[0] - 8, mail[1] - 24, 17, 11); px(c, '#f5a0b0', mail[0] - 8, mail[1] - 24, 17, 2); px(c, '#f8eab5', mail[0] - 5, mail[1] - 19, 8, 4);
      px(c, '#7a83c7', mail[0] + 9, mail[1] - 28, 2, 9); px(c, '#7a83c7', mail[0] + 10, mail[1] - 28, 5, 4);
    },
  });
  block(25, 12);
  world.spots.push({ x: mail[0], y: mail[1] + 11, hit: [mail[0] - 14, mail[1] - 32, 30, 34], label: 'Open the mailbox', marker: [mail[0], mail[1] - 30], href: `${data.about}#contact` });

  for (let x = 0; x < COLS; x++) {
    const y = (ROWS - 1) * T + 10;
    px(ctx, LINE, x * T, y - 12, 16, 4); px(ctx, '#f8eab5', x * T, y - 11, 16, 2);
    px(ctx, LINE, x * T + 5, y - 17, 6, 18); px(ctx, '#f8eab5', x * T + 6, y - 16, 4, 16); px(ctx, '#c1b698', x * T + 9, y - 16, 1, 16);
  }
  for (const [from, to] of [[6, 11], [14, 24.6], [28.6, 34.4]]) {
    const x = (FENCE + 0.5) * T;
    for (let y = from * T; y < to * T; y += 12) world.things.push({ y: y + 12, draw(c) { if (!inView(x - 4, y - 8, 9, 24)) return; px(c, LINE, x - 1, y - 4, 4, 16); px(c, '#f8eab5', x, y - 4, 2, 16); px(c, LINE, x - 3, y - 6, 8, 12); px(c, '#f8eab5', x - 2, y - 5, 6, 10); px(c, '#c1b698', x + 2, y - 5, 2, 10); } });
    block(FENCE, from, 1, to - from);
  }
  const parasol = sprite(46, 54, (c) => {
    px(c, LINE, 21, 12, 4, 42); px(c, '#c48f63', 22, 12, 2, 41);
    for (let y = 0; y < 14; y++) { const half = 4 + y * 1.4; px(c, LINE, 23 - half - 1, 2 + y, half * 2 + 2); for (let k = -3; k < 3; k++) px(c, k % 2 ? '#fffaf0' : '#e07f92', 23 + (k * half) / 3, 2 + y, half / 3 + 1); }
    px(c, LINE, 7, 36, 32, 9); px(c, '#fff4d8', 8, 37, 30, 6); c.drawImage(icon('tea'), 0, 0, 17, 17, 9, 27, 12, 12); c.drawImage(icon('macaron'), 0, 0, 17, 17, 26, 29, 10, 10);
  });
  for (const x of [58.6 * T, 65.6 * T]) { world.things.push(stand(x, 15.4 * T, parasol, 22)); block(x / T - 0.5, 14.5, 1, 0.8); }
  const post = [41.6 * T, 25 * T];
  world.things.push({ y: post[1], draw(c) { px(c, LINE, post[0] - 2, post[1] - 24, 5, 25); px(c, '#b68868', post[0] - 1, post[1] - 24, 3, 24); sign(c, 'BIG FIELD', post[0], post[1] - 38); px(c, LINE, post[0] + 34, post[1] - 34, 3, 8); px(c, LINE, post[0] + 37, post[1] - 32, 2, 4); } });
  block(41, 24);

  const [millX, millY] = [71.5 * T, 7.4 * T];
  const mill = sprite(44, 86, (c) => {
    for (let y = 0; y < 66; y++) { const half = 11 + y * 0.14; px(c, LINE, 22 - half - 1, 20 + y, half * 2 + 2); px(c, y % 9 ? '#fff4d8' : '#ecd3ac', 22 - half, 20 + y, half * 2); }
    for (let y = 0; y < 18; y++) { const half = 3 + y * 0.65; px(c, LINE, 22 - half - 1, 3 + y, half * 2 + 2); px(c, '#e58ca2', 22 - half, 3 + y, half * 2); }
    box(c, 15, 62, 14, 24, '#8fc99b'); box(c, 16, 38, 12, 12, '#f2d285');
  });
  world.things.push(stand(millX, millY, mill, 40), {
    y: millY + 1,
    draw(c, t) {
      if (!inView(millX - 46, millY - 110, 92, 100)) return;
      c.save(); c.translate(millX, millY - 62); c.rotate(t * 0.7);
      for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); px(c, LINE, -1, 0, 3, 42); px(c, LINE, 1, 9, 11, 33); px(c, i % 2 ? '#f9c8d1' : '#fffaf0', 2, 10, 9, 31); for (let y = 16; y < 40; y += 7) px(c, '#d6b898', 2, y, 9, 1); }
      px(c, LINE, -3, -3, 7, 7); px(c, '#efc04a', -2, -2, 5, 5); c.restore();
    },
  });
  block(70, 6, 3, 1.4);

  block(0, ROWS - 1, COLS); block(0, 6, 1, ROWS - 6); block(COLS - 1, 6, 1, ROWS - 6);

  const flies = Array.from({ length: 30 }, () => [rand() * wide, 12 * T + rand() * 22 * T, rand() * 9]);
  world.over.push((c, t) => {
    if (life.night < 0.5) return;
    for (const [x, y, k] of flies) {
      if (Math.sin(t * 1.6 + k) < 0.1) continue;
      const fx = x + Math.sin(t * 0.6 + k) * 14;
      const fy = y + Math.cos(t * 0.8 + k * 2) * 9;
      px(c, 'rgb(240 255 150 / .3)', fx - 1, fy - 1, 4, 4); px(c, '#f8ffb8', fx, fy, 2, 2);
    }
  });
  world.zones.push(
    { title: 'Front door', icon: 'home', x: mid - 32, y: 13 * T, w: 64, h: 48 }, { title: 'Seed shop', icon: 'carrot-seed', x: shopX - 32, y: shopY + 12, w: 64, h: 24 },
    { title: 'Café door', icon: 'latte', x: CAFE - 32, y: 13 * T, w: 64, h: 32 }, { title: 'Pond', icon: 'can', x: seat[0] - 32, y: seat[1] + 12, w: 64, h: 24 }, { title: 'Big field', icon: 'sunflower', x: 58 * T, y: 25 * T, w: 64, h: 48 },
  );
  return world;
}
