import { gardenTree, px, random, sheet, type Ctx } from './art';
import { LINE, blob, blobs, drawCritter } from './critters';
import { icon } from './items';
import { T, bench, box, heart, inView, shadow, show, sign, sprite, stand, upDoor, type Door, type MuseumData, type Player, type World } from './kit';
import { drawFlag } from './flag';
import { BEDS, inSoil } from './garden';
import type { Life } from './life';
import { LOTUS, LOTUS_JAR, SUGAR_PALM, drawFountain, drawKrama, drawLotuses, drawPads } from './lotus';
import { cropRows, drawBed, drawTilled } from './soil';
import { play } from './sound';

const COLS = 94;
const ROWS = 73;
const MID = 47 * T;
const HOUSE = 26 * T;
const BASIN = 41 * T;
const BARN = 12 * T;
const BACK = 13.4 * T;
const SIDE = 11.5 * T;
const CAFE = 23 * T;
const SHOP = 71 * T;
const FRONTS = 35 * T;
const [PALACE, STEPS] = [22 * T, 24 * T];
const WALK = 25.7 * T;
const ROAD = 36.3 * T;
const SQUARE = [39 * T, 11.8 * T, 6.6 * T];
const FENCE = 52;
const LANE = 62.6 * T;
const TREES: [x: number, y: number, seed: number, apples: boolean][] = [
  [13.5, 41.5, 4, true], [8.5, 27, 9, false], [80.5, 42.5, 15, true], [85.5, 28, 22, false],
  [6.5, 47.5, 41, false], [84.5, 48.8, 12, true], [16.5, 49.6, 33, false], [10.5, 69.5, 27, false], [83.5, 69.5, 19, false],
  [9.5, 18, 5, false], [5, 22.6, 14, false], [32.6, 13, 31, false], [72, 22.6, 17, false], [79.5, 17, 25, false], [88, 14, 8, false], [4.5, 36, 11, false], [89.5, 37.5, 37, false],
];

const PALMS = [[37.5, 11.8], [56.5, 11.8], [14.6, 34.4], [31.4, 33.8], [62.6, 33.8], [79.4, 34.4], [36.8, 47.4], [57.2, 47.4]];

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

function drawPalace(ctx: Ctx, x: number, foot: number) {
  const [gold, light, dark, trim] = ['#efb040', '#ffd97a', '#cf8a2c', '#5f9a83'];
  const roof = (base: number, tall: number, wide: number, top: number) => {
    for (let i = 0; i < tall; i++) {
      const half = Math.round(top + (wide - top) * (1 - i / tall) ** 1.5);
      px(ctx, LINE, x - half - 1, base - i, half * 2 + 2); px(ctx, i < 4 ? trim : i % 6 === 0 ? dark : gold, x - half, base - i, half * 2);
      if (i >= 4) for (let k = (i % 12 < 6 ? 0 : 5) - half + (half % 10); k < half - 3; k += 10) px(ctx, i % 6 === 1 ? light : dark, x + k, base - i, i % 6 === 1 ? 7 : 1);
    }
    for (const side of [-1, 1]) for (let i = 0; i < 13; i++) { const at = x + side * (wide + Math.round(Math.sin(i / 5) * 5)); px(ctx, LINE, at - 2, base - i - 1, 5, 3); px(ctx, light, at - 1, base - i, 3); }
  };
  const spire = (at: number, base: number, scale: number) => {
    let y = base;
    for (const half of [11, 9, 7, 5, 4, 3, 2]) { const [w, h] = [Math.round(half * scale), Math.round(7 * scale)]; px(ctx, LINE, at - w - 1, y - h, w * 2 + 3, h + 1); px(ctx, gold, at - w, y - h + 1, w * 2 + 1, h - 1); px(ctx, light, at - w, y - h + 1, Math.max(1, w / 2), h - 1); px(ctx, dark, at - w, y - 1, w * 2 + 1); y -= h; }
    px(ctx, LINE, at - 1, y - Math.round(16 * scale), 3, Math.round(16 * scale)); px(ctx, light, at, y - Math.round(16 * scale), 1, Math.round(16 * scale));
  };
  for (const side of [-100, 100]) spire(x + side, foot - 112, 0.8);
  roof(foot - 94, 40, 134, 88);
  roof(foot - 126, 32, 92, 52);
  roof(foot - 152, 24, 56, 20);
  spire(x, foot - 174, 1.1);
  px(ctx, LINE, x - 121, foot - 94, 242, 94); px(ctx, '#fff3da', x - 120, foot - 93, 240, 92);
  for (let y = foot - 82; y < foot - 14; y += 11) px(ctx, '#f3dfbd', x - 120, y, 240, 1);
  px(ctx, '#dcc6d2', x - 120, foot - 13, 240, 12); px(ctx, '#f8ebf0', x - 120, foot - 13, 240, 3); for (let k = -112; k < 120; k += 16) px(ctx, '#c5a9bb', x + k, foot - 9, 1, 8);
  px(ctx, LINE, x - 125, foot - 97, 250, 8); px(ctx, gold, x - 124, foot - 96, 248, 6); px(ctx, light, x - 124, foot - 96, 248, 2);
  for (const side of [-69, 69, -99, 99]) {
    for (let y = 0; y < 48; y++) { const half = y < 12 ? Math.round(9 * Math.sqrt(1 - ((12 - y) / 12) ** 2)) : 9; if (!half) continue; px(ctx, LINE, x + side - half - 2, foot - 66 + y, half * 2 + 4); px(ctx, gold, x + side - half - 1, foot - 66 + y, half * 2 + 2); px(ctx, y % 14 === 13 ? '#fffaf0' : '#f2d285', x + side - half, foot - 66 + y, half * 2); }
    px(ctx, '#fffaf0', x + side, foot - 64, 1, 45); px(ctx, LINE, x + side - 12, foot - 19, 24, 4); px(ctx, light, x + side - 11, foot - 18, 22, 2);
  }
  for (const side of [-116, -84, -54, -34, 34, 54, 84, 116]) { px(ctx, LINE, x + side - 4, foot - 90, 9, 90); px(ctx, '#ffffff', x + side - 3, foot - 90, 7, 89); px(ctx, '#dcccd8', x + side + 2, foot - 90, 2, 89); for (const y of [foot - 90, foot - 7]) { px(ctx, LINE, x + side - 6, y, 13, 7); px(ctx, gold, x + side - 5, y + 1, 11, 5); px(ctx, light, x + side - 5, y + 1, 11, 1); } }
  for (let i = 0; i < 42; i++) { const half = Math.round((42 - i) * 1.05); px(ctx, LINE, x - half - 1, foot - 90 - i, half * 2 + 3); px(ctx, i < 3 ? trim : '#b5304c', x - half, foot - 90 - i, half * 2 + 1); px(ctx, gold, x - half, foot - 90 - i, 4); px(ctx, gold, x + half - 3, foot - 90 - i, 4); }
  ctx.drawImage(LOTUS, x - 17, foot - 118, 34, 24);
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

export function buildYard(data: MuseumData, pixels: Map<string, HTMLCanvasElement>, life: Life, walker: { x: number; y: number }): World {
  const wide = COLS * T;
  const mid = MID;
  const foot = HOUSE;
  const lift = foot - 11 * T;
  const [base, ctx] = sheet(wide, ROWS * T);
  const rand = random(8);
  const world: World = {
    name: 'garden', cols: COLS, rows: ROWS, solid: new Uint8Array(COLS * ROWS), base, under: [], things: [], spots: [], over: [], glow: [], zones: [],
    start: [mid, foot + 3.4 * T],
    doors: [upDoor('inside', mid, foot), upDoor('farm', mid, BARN), upDoor('shop', SHOP, FRONTS), upDoor('cafe', CAFE, FRONTS), upDoor('gallery', PALACE, STEPS)],
    soil: inSoil,
  };
  const block = (cx: number, cy: number, w = 1, h = 1) => {
    for (let y = Math.floor(cy); y < cy + h; y++) for (let x = Math.floor(cx); x < cx + w; x++) world.solid[y * COLS + x] = 1;
  };

  px(ctx, '#9dca86', 0, 0, wide, ROWS * T);
  for (let i = 0; i < 9500; i++) {
    const x = rand() * wide;
    const y = rand() * ROWS * T;
    const c = rand() > 0.5 ? '#add692' : '#8ebd7c';
    px(ctx, c, x, y, 1, 3); px(ctx, c, x + 2, y + 1, 1, 2);
  }
  const path = (inside: (x: number, y: number, grow: number) => boolean) => {
    for (const [grow, color] of [[1.5, '#cb9d7b'], [0, '#eeca95']] as const)
      for (let y = BARN - 8; y < ROWS * T; y++) for (let x = 0; x < wide; x++) if (inside(x, y, grow)) px(ctx, color, x, y);
  };
  const wave = (v: number) => Math.sin(v / 7) * 1.5 + Math.sin(v / 3) * 0.8;
  const round = (x: number, y: number, g: number) => Math.hypot((x - mid) / (SQUARE[1] + g), (y - SQUARE[0]) / (SQUARE[2] + g)) < 1;
  const paved = (x: number, y: number, g: number) => {
    const [across, down] = [14 + wave(x) + g, 14 + wave(y) + g];
    const out = Math.abs(x - mid);
    return round(x, y, g) || (out < down + 7 && y > foot - 8 && y < 71 * T) || (Math.abs(out - SIDE) < down && y > BACK + 48 && y < ROAD) || (Math.abs(y - BACK) < across && out < SIDE - 48) || (out >= SIDE - 48 && y <= BACK + 48 && Math.abs(Math.hypot(out - SIDE + 48, y - BACK - 48) - 48) < 14 + g)
      || (Math.abs(y - WALK) < across && x > PALACE - 60 + ((y - WALK) / 4) ** 2 - g && x < mid - SIDE)
      || (Math.abs(y - ROAD) < across && x > CAFE - 40 + ((y - ROAD) / 4) ** 2 - g && x < SHOP + 40 - ((y - ROAD) / 4) ** 2 + g) || (Math.abs(y - LANE) < across && x > 4 * T - g && x < (COLS - 4) * T + g);
  };
  path(paved);
  for (let i = 0; i < 1700; i++) {
    const x = rand() * wide;
    const y = BARN + rand() * (ROWS * T - BARN);
    if (paved(x, y, -5)) px(ctx, rand() > 0.5 ? '#e0b684' : '#f6d8a3', x, y, 3, 2);
  }

  for (let y = Math.floor(SQUARE[0] - SQUARE[2]); y < SQUARE[0] + SQUARE[2]; y++) for (let x = Math.floor(mid - SQUARE[1]); x < mid + SQUARE[1]; x++) {
    if (!round(x, y, -3)) continue;
    const row = Math.floor(y / 10);
    const joint = y % 10 === 0 || (x + (row % 2) * 9) % 18 === 0;
    px(ctx, !round(x, y, -5) ? '#b89a94' : !round(x, y, -14) ? (Math.round(Math.atan2(y - SQUARE[0], x - mid) * 30) % 4 ? '#f9d3d6' : '#e3aeb4') : joint ? '#dcc6b6' : y % 10 === 1 ? '#fbf1e2' : '#f2e2d0', x, y);
  }

  const pond = [71 * T, 43 * T];
  const wobble = (y: number) => Math.sin(y / 4) * 2;
  for (let y = -32; y <= 32; y++) px(ctx, '#e8cd92', pond[0] - 65 * Math.sqrt(1 - (y / 33) ** 2) - wobble(y), pond[1] + y, 130 * Math.sqrt(1 - (y / 33) ** 2) + wobble(y) * 2);
  for (let y = -28; y <= 28; y++) px(ctx, y < -21 ? '#78b6c5' : '#8acad2', pond[0] - 60 * Math.sqrt(1 - (y / 29) ** 2) - wobble(y), pond[1] + y, 120 * Math.sqrt(1 - (y / 29) ** 2) + wobble(y) * 2);
  drawPads(ctx, pond[0], pond[1]);
  block(68, 41, 6, 4); block(67, 42, 8, 2);
  world.under.push((c, t) => {
    for (let i = 0; i < 7; i++) if (Math.sin(t * 1.4 + i * 1.7) > 0) px(c, '#b6e3e2', pond[0] - 42 + ((i * 29) % 80), pond[1] - 16 + ((i * 17) % 34), 7, 1);
    drawLotuses(c, pond[0], pond[1], t, false);
    const swim = Math.sin(t * 0.35) * 26;
    c.save(); c.beginPath(); c.rect(pond[0] - 60, pond[1] - 50, 120, 52); c.clip();
    drawCritter(c, 'duck', Math.round(pond[0] + swim), Math.round(pond[1] + 8 + Math.sin(t * 2)), Math.cos(t * 0.35) > 0 ? 'right' : 'left', 0, 0, t % 3.7 < 0.13);
    c.restore();
    px(c, '#b6e3e2', pond[0] + swim - 11, pond[1] + 2, 22, 1); px(c, '#d5f0ee', pond[0] + swim - 8, pond[1] + 1, 16, 1);
    drawLotuses(c, pond[0], pond[1], t, true);
  });
  const dip = (p: Player, x: number, y: number) => { life.fill(); play('fill'); p.burst('water', x, y, 10); p.pop('can', [x, y]); };
  for (const [x, y, dx, dy] of [[66.3, 43, 14, 0], [75.7, 43, -14, 0], [71, 45.7, 0, -16], [71, 40.6, 0, 14]])
    world.spots.push({ x: x * T, y: y * T, hit: [pond[0] - 62, pond[1] - 28, 124, 56], label: 'Fill the can', marker: [x * T + dx, y * T + dy - 10], reach: 30, use: (p) => dip(p, x * T + dx, y * T + dy) });

  for (const bed of BEDS) drawBed(ctx, bed, rand);
  world.under.push((c) => drawTilled(c, life.field));
  for (const bed of BEDS) world.things.push(...cropRows(bed, () => life.field, walker));
  const [crowX, crowY] = [32.9 * T, 46.4 * T];
  const scarecrow = sprite(34, 46, (c) => {
    px(c, LINE, 15, 18, 4, 28); px(c, '#c48f63', 16, 18, 2, 27); px(c, LINE, 2, 21, 30, 4); px(c, '#c48f63', 3, 22, 28, 2);
    box(c, 7, 19, 20, 15, '#8d9cd6'); for (const [x, y] of [[10, 23], [19, 28]]) box(c, x, y, 6, 5, '#f392a4');
    for (const x of [3, 28]) px(c, '#efd069', x, 20, 3, 6);
    blobs(c, [[17, 12, 7, 6, '#f7e0b2']]); px(c, LINE, 13, 11, 2, 3); px(c, LINE, 19, 11, 2, 3); px(c, '#f28497', 11, 14, 2, 1); px(c, '#f28497', 21, 14, 2, 1); px(c, LINE, 16, 15, 3, 1);
    px(c, LINE, 6, 5, 23, 4); px(c, '#dba878', 7, 6, 21, 2); px(c, LINE, 11, 0, 13, 6); px(c, '#dba878', 12, 1, 11, 5); px(c, '#e8606a', 12, 4, 11, 1);
  });
  world.things.push(stand(crowX, crowY, scarecrow, 14));
  block(32, 45);
  world.spots.push({
    x: crowX, y: crowY + 12, hit: [crowX - 8, crowY - 45, 24, 44], label: 'Say hi to the scarecrow', marker: [crowX, crowY - 51], reach: 18,
    use(p) { play('soft'); p.tell(['...', '...', 'Hi.'][Math.min(2, life.s.tally.scarecrow ?? 0)]); life.repeat('scarecrow', 'scarecrow', 3); },
  });
  const barrel = sprite(26, 30, (c) => { box(c, 1, 3, 24, 27, '#c48f63'); for (const x of [7, 13, 19]) px(c, '#a9744f', x, 6, 1, 23); for (const y of [11, 23]) { px(c, LINE, 0, y, 26, 3); px(c, '#b9c4d8', 1, y + 1, 24, 1); } blobs(c, [[13, 4, 10, 3, '#8acad2']]); px(c, '#b6e3e2', 8, 3, 7, 1); });
  for (const [bx, by] of [[34.5, 49.9], [16, 61.9], [29, 61.9], [65, 61.9], [78, 61.9]]) {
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

  ctx.save(); ctx.translate(0, lift);
  const wall = 11 * T;
  px(ctx, LINE, left - 1, 84, 274, wall - 84);
  px(ctx, '#f8e6c6', left, 85, 272, wall - 86);
  for (let y = 98; y < wall - 12; y += 11) px(ctx, '#ecd3ac', left, y, 272, 1);
  px(ctx, '#cdbfca', left, wall - 13, 272, 12);
  for (let x = left; x < right; x += 17) { px(ctx, '#e5d9e1', x + 1, wall - 12, 15, 4); px(ctx, '#a998ab', x + 16, wall - 13, 1, 12); }
  for (const x of [left, right - 7]) { px(ctx, LINE, x - 1, 84, 9, wall - 84); px(ctx, '#e8b981', x, 85, 7, wall - 86); px(ctx, '#f6d3a0', x + 1, 85, 2, wall - 86); }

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
    world.glow.push({ x: wx, y: lift + 62, r: 30, on: () => true });
  }
  for (const wx of [mid - 100, mid - 56, mid + 56, mid + 100]) {
    const wy = 116;
    for (const x of [wx - 24, wx + 16]) { box(ctx, x, wy - 2, 9, 34, '#8fc99b'); for (let y = wy + 2; y < wy + 28; y += 5) px(ctx, '#6aa878', x + 2, y, 5, 1); }
    px(ctx, LINE, wx - 16, wy - 2, 33, 34); px(ctx, '#fffaf0', wx - 15, wy - 1, 31, 32); px(ctx, '#f2d285', wx - 13, wy + 1, 27, 28); px(ctx, '#fbe7ad', wx - 13, wy + 1, 27, 8);
    px(ctx, '#fffaf0', wx, wy, 1, 30); px(ctx, '#fffaf0', wx - 14, wy + 14, 29, 1);
    for (let i = 0; i < 7; i++) { px(ctx, '#f9c8d1', wx - 13, wy + 1 + i, 9 - i, 1); px(ctx, '#f9c8d1', wx + 5 + i, wy + 1 + i, 9 - i, 1); }
    box(ctx, wx - 19, wy + 33, 39, 9, '#c48f63');
    for (let i = 0; i < 9; i++) { px(ctx, '#6fae6b', wx - 17 + i * 4, wy + 29, 3, 5); px(ctx, ['#f2849e', '#fff4d0', '#efd069'][i % 3], wx - 17 + i * 4, wy + 26 + (i % 2) * 2, 3, 3); }
    world.glow.push({ x: wx, y: lift + wy + 14, r: 34, on: () => true });
  }

  ctx.restore();
  doorFrame(ctx, mid, foot);
  drawShed(ctx, mid, BARN); doorFrame(ctx, mid, BARN); doorstep(ctx, mid, BARN);
  drawShop(ctx, SHOP, FRONTS); doorFrame(ctx, SHOP, FRONTS); doorstep(ctx, SHOP, FRONTS);
  drawCafe(ctx, CAFE, FRONTS); doorFrame(ctx, CAFE, FRONTS); doorstep(ctx, CAFE, FRONTS);
  drawPalace(ctx, PALACE, STEPS); doorFrame(ctx, PALACE, STEPS); doorstep(ctx, PALACE, STEPS);
  sign(ctx, 'MY GALLERY', PALACE, STEPS - 72, '#ffe28a');
  sign(ctx, 'CAFE', CAFE, FRONTS - 114);
  sign(ctx, 'MY FARM', mid, BARN - 73);
  sign(ctx, 'GIFT SHOP', SHOP, FRONTS - 110);
  sign(ctx, data.name.length <= 12 ? data.name : 'HOME', mid, foot - 71);
  const [house, shed, shop, cafe, palace] = world.doors;
  world.things.push({ y: 0, draw(c) { drawLeaf(c, house, '#8fc99b', '#b9e0b0', '#6aa878'); drawLeaf(c, shed, '#c48f63', '#eac290', '#a9744f'); drawLeaf(c, shop, '#b48ad8', '#d9c2f0', '#8f68b5'); drawLeaf(c, cafe, '#c9566f', '#eb8a9b', '#a33f56'); drawLeaf(c, palace, '#b5304c', '#d6566d', '#8c2f50'); } });
  world.over.push((c, t) => { if (!life.tale.news) return; const y = FRONTS - 128 - Math.round(Math.abs(Math.sin(t * 3)) * 3); px(c, LINE, CAFE - 7, y - 12, 15, 15); px(c, '#f7d154', CAFE - 6, y - 11, 13, 13); px(c, LINE, CAFE - 1, y + 3, 3, 2); px(c, '#7a1f45', CAFE - 1, y - 9, 3, 6); px(c, '#7a1f45', CAFE - 1, y - 1, 3, 2); });
  doorstep(ctx, mid, foot);
  world.things.push({ y: BASIN, draw(c, t) { if (inView(mid - 74, BASIN - 116, 148, 120)) drawFountain(c, mid, BASIN, t); } });
  block(43, 39, 8, 2);
  world.spots.push({
    x: mid, y: BASIN + 14, hit: [mid - 68, BASIN - 110, 136, 112], label: 'Make a wish', marker: [mid, BASIN - 118], reach: 40,
    use(p) { play('fill'); p.burst('water', mid, BASIN - 28, 14); p.burst('heart', mid, BASIN - 60, 12); },
  });
  world.glow.push({ x: mid, y: BASIN - 45, r: 80, on: () => true });
  for (const x of [SHOP - 38, SHOP + 38, CAFE - 38, CAFE + 38]) { world.things.push(stand(x, FRONTS + 9, LOTUS_JAR, 22)); block(x / T - 0.5, FRONTS / T, 1); }
  world.glow.push(...[-41, 41].map((x) => ({ x: mid + x, y: BARN - 38, r: 26, on: () => true })), ...[-45, 45].map((x) => ({ x: SHOP + x, y: FRONTS - 40, r: 34, on: () => true })), ...[-48, 48].map((x) => ({ x: CAFE + x, y: FRONTS - 42, r: 38, on: () => true })), ...[-90, -48, 48, 90].map((x) => ({ x: PALACE + x, y: STEPS - 46, r: 40, on: () => true })));
  for (const x of [-40, 40]) { world.things.push(stand(PALACE + x, STEPS + 9, LOTUS_JAR, 22)); block((PALACE + x) / T - 0.5, STEPS / T, 1); }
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
      c.fillRect(Math.round(left + 68 + Math.sin(t + i) * 3 + rise * 0.4), lift + Math.round(-rise), Math.round(r * 2), Math.round(r * 1.5));
    }
    if (!life.s.owned.includes('lights')) return;
    for (let i = 0; i < 25; i++) {
      const x = Math.round(mid - 146 + i * 12.2);
      if (Math.abs(x - mid) < 34) continue;
      const y = foot - 69 + Math.round(Math.abs(Math.sin((i / 24) * Math.PI * 4)) * 6);
      px(c, LINE, x - 6, y - 1, 12, 1);
      const bright = Math.sin(t * 2 + i * 2.1) > -0.3;
      px(c, bright ? ['#ffd1da', '#fff1ab', '#cfe0ff'][i % 3] : '#c9a9ae', x, y, 3, 4);
    }
  });
  for (let i = 0; i < 4; i++) world.glow.push({ x: mid - 108 + i * 72, y: foot - 66, r: 26, on: () => life.s.owned.includes('lights') });
  block(0, 0, COLS, 6); block(38, 15, 18, 11); block(43, 6, 8, 6); block(66, 28, 10, 7); block(18, 28, 10, 7); block(14, 11, 16, 13);
  for (const { x, y } of world.doors) for (const cx of [x / T - 1, x / T]) world.solid[(y / T - 1) * COLS + cx] = 0;

  for (const [x, y] of [[left + 14, foot + 6], [mid - 42, foot + 8], [mid + 42, foot + 8], [right - 14, foot + 6]]) {
    blobs(ctx, [[x, y, 15, 8, '#74ad74']]); blob(ctx, x - 2, y - 3, 10, 4, '#8fc488');
    for (let i = 0; i < 7; i++) { const fx = x - 12 + rand() * 22; const fy = y - 6 + rand() * 9; px(ctx, ['#f2849e', '#fff4d0', '#c3b5ea'][i % 3], fx, fy, 3, 3); px(ctx, '#efd069', fx + 1, fy + 1); }
    block(x / T - 0.7, foot / T, 1);
  }
  for (let i = 0; i < 620; i++) {
    const x = rand() * wide;
    const y = 7 * T + rand() * (ROWS - 9) * T;
    if ([-T, 0, T].some((d) => world.solid[Math.floor((y + d) / T) * COLS + Math.floor(x / T)]) || paved(x, y, 6) || [-14, 0, 14].some((d) => inSoil((x + d) / T, y / T) || inSoil(x / T, (y + d) / T) || inSoil((x + d) / T, (y + d) / T)) || Math.hypot((x - pond[0]) / 70, (y - pond[1]) / 38) < 1) continue;
    const c = ['#f2849e', '#f8eab5', '#efd069', '#9399d8'][Math.floor(rand() * 4)];
    px(ctx, '#7fb279', x + 1, y + 2, 1, 3); px(ctx, c, x, y, 3, 1); px(ctx, c, x + 1, y - 1, 1, 3); px(ctx, '#b78826', x + 1, y);
  }

  for (const [x, y] of PALMS) { world.things.push(stand(x * T, y * T, SUGAR_PALM, 16)); block(x - 0.4, y - 0.6, 0.8, 0.6); }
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

  const [nestX, nestY] = [61.4 * T, 31 * T];
  const nest = sprite(30, 16, (c) => { blobs(c, [[15, 9, 12, 5, '#e3bd74']]); blob(c, 15, 7, 9, 3, '#a97f4c'); for (let i = 0; i < 9; i++) px(c, '#f5dc9c', 3 + i * 3, 8 + (i % 3) * 2, 3, 1); });
  world.things.push({ y: nestY, draw(c) { shadow(c, nestX - 13, nestY, 26); c.drawImage(nest, nestX - 15, nestY - 15); if (life.daily('egg')) c.drawImage(icon('egg'), 0, 0, 17, 17, nestX - 6, nestY - 17, 12, 12); } });
  block(61, 30);
  world.spots.push({
    x: nestX, y: nestY + 11, hit: [nestX - 16, nestY - 18, 32, 22], label: () => (life.daily('egg') ? 'Take the egg' : 'Look in the nest'), marker: [nestX, nestY - 20],
    use(p) { if (life.gather('egg', 'egg')) { p.pop('egg', [nestX, nestY - 8]); play('pick'); } else p.tell('More eggs tomorrow'); },
  });

  const [shopX, shopY] = [60.5 * T, 49.6 * T];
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
  block(58, 48, 5, 2);
  world.spots.push({ x: shopX, y: shopY + 16, hit: [shopX - 38, shopY - 62, 76, 64], label: 'Shop', marker: [shopX, shopY - 64], reach: 34, use: (p) => p.panel('shop') });
  world.spots.push({ x: shopX, y: shopY - 34, hit: [0, 0, 0, 0], label: 'Shop', marker: [shopX, shopY - 64], reach: 30, use: (p) => p.panel('shop') });

  const [rugX, rugY] = [40.8 * T, 31.2 * T];
  drawKrama(ctx, rugX - 35, rugY - 22, 70, 45);
  const hamper = sprite(24, 26, (c) => { for (let i = 0; i < 18; i++) px(c, LINE, 3 + i, 9 - Math.round(Math.sin((i / 17) * Math.PI) * 8), 2, 3); box(c, 0, 10, 24, 16, '#dba878'); px(c, '#c48f63', 2, 17, 20, 1); px(c, '#fffaf0', 4, 8, 14, 5); px(c, '#e8606a', 6, 9, 3, 3); for (let x = 3; x < 22; x += 4) px(c, '#b98256', x, 20, 2, 3); });
  world.things.push(stand(rugX + 22, rugY - 4, hamper));
  block(41, 30);
  world.spots.push({ x: rugX - 8, y: rugY + 18, hit: [rugX - 36, rugY - 23, 72, 46], label: 'Have a picnic', marker: [rugX - 8, rugY - 30], reach: 22, use(p) { p.rest({ x: rugX - 8, y: rugY + 6, z: rugY + 7, dir: 'down', cut: 36, off: [rugX - 8, rugY + 16] }); play('soft'); } });

  const [poleX, poleY] = [40.8 * T, 29.4 * T];
  world.things.push({ y: poleY, draw(c, t) { drawFlag(c, poleX, poleY, t); } });
  block(40, 28);

  const easel = [MID + 7 * T, 33.8 * T];
  show(world, data.pieces, pixels, life, { x: easel[0], top: easel[1] - 84, y: easel[1], wide: 52, high: 50, easel: true, pick: () => life.s.day });
  block(easel[0] / T - 1, easel[1] / T - 0.8, 2, 0.6);

  const seat = [72.2 * T, 47.4 * T];
  world.things.push(bench(seat[0] - 24, seat[1], '#9aca99'));
  block(70.8, 46.6, 3, 0.4);
  world.spots.push({ x: seat[0], y: seat[1] + 11, hit: [seat[0] - 24, seat[1] - 16, 48, 18], label: 'Sit by the pond', marker: [seat[0], seat[1] - 34], reach: 26, use(p) { p.rest({ x: seat[0], y: seat[1] - 3, z: seat[1] + 1, dir: 'down', cut: 36, off: [seat[0], seat[1] + 12] }); if (life.night > 0.6) life.secret('fireflies'); } });

  const mail = [50.6 * T, 28 * T];
  world.things.push({
    y: mail[1],
    draw(c) {
      px(c, LINE, mail[0] - 2, mail[1] - 14, 5, 15); px(c, '#b68868', mail[0] - 1, mail[1] - 14, 3, 14);
      px(c, LINE, mail[0] - 9, mail[1] - 25, 19, 13); px(c, '#f2849e', mail[0] - 8, mail[1] - 24, 17, 11); px(c, '#f5a0b0', mail[0] - 8, mail[1] - 24, 17, 2); px(c, '#f8eab5', mail[0] - 5, mail[1] - 19, 8, 4);
      px(c, '#7a83c7', mail[0] + 9, mail[1] - 28, 2, 9); px(c, '#7a83c7', mail[0] + 10, mail[1] - 28, 5, 4);
    },
  });
  block(50, 27);
  world.spots.push({ x: mail[0], y: mail[1] + 11, hit: [mail[0] - 14, mail[1] - 32, 30, 34], label: 'Open the mailbox', marker: [mail[0], mail[1] - 30], href: `${data.about}#contact` });

  for (let x = 0; x < COLS; x++) {
    const y = (ROWS - 1) * T + 10;
    px(ctx, LINE, x * T, y - 12, 16, 4); px(ctx, '#f8eab5', x * T, y - 11, 16, 2);
    px(ctx, LINE, x * T + 5, y - 17, 6, 18); px(ctx, '#f8eab5', x * T + 6, y - 16, 4, 16); px(ctx, '#c1b698', x * T + 9, y - 16, 1, 16);
  }
  const fence = sprite(12, 20, (c) => { px(c, LINE, 0, 6, 12, 4); px(c, '#f8eab5', 0, 7, 12, 2); px(c, LINE, 3, 1, 6, 18); px(c, '#f8eab5', 4, 2, 4, 16); px(c, '#c1b698', 7, 2, 1, 16); });
  for (const [from, to] of [[5, 42], [52, 89]]) {
    const y = (FENCE + 0.8) * T;
    world.things.push({ y, draw(c) { for (let x = from * T; x < to * T; x += 12) if (inView(x, y - 20, 12, 20)) c.drawImage(fence, x, y - 19); } });
    block(from, FENCE, to - from, 1);
  }
  const parasol = sprite(46, 54, (c) => {
    px(c, LINE, 21, 12, 4, 42); px(c, '#c48f63', 22, 12, 2, 41);
    for (let y = 0; y < 14; y++) { const half = 4 + y * 1.4; px(c, LINE, 23 - half - 1, 2 + y, half * 2 + 2); for (let k = -3; k < 3; k++) px(c, k % 2 ? '#fffaf0' : '#e07f92', 23 + (k * half) / 3, 2 + y, half / 3 + 1); }
    px(c, LINE, 7, 36, 32, 9); px(c, '#fff4d8', 8, 37, 30, 6); c.drawImage(icon('tea'), 0, 0, 17, 17, 9, 27, 12, 12); c.drawImage(icon('macaron'), 0, 0, 17, 17, 26, 29, 10, 10);
  });
  for (const x of [19.5 * T, 26.5 * T]) { world.things.push(stand(x, 41.4 * T, parasol, 22)); block(x / T - 0.5, 40.5, 1, 0.8); }
  const signpost = (text: string, x: number, y: number, way?: -1 | 1) => {
    const side = text.length * 3 + 7;
    world.things.push({ y, draw(c) {
      if (!inView(x - 45, y - 45, 90, 50)) return;
      px(c, LINE, x - 2, y - 24, 5, 25); px(c, '#b68868', x - 1, y - 24, 3, 24); sign(c, text, x, y - 38);
      if (way) for (let i = 0; i < 4; i++) px(c, LINE, x + way * (side + i) - (way < 0 ? 1 : 0), y - 34 + i, 1, 8 - i * 2);
    } });
    block(Math.floor(x / T), Math.floor(y / T - 0.5));
  };
  signpost('BIG FIELD', 43 * T, 52.9 * T);
  signpost('CAFE', 33 * T, 39.4 * T, -1);
  signpost('GIFT SHOP', 61.4 * T, 39.4 * T, 1);
  signpost('MY FARM', 60.6 * T, 26.4 * T);

  const [millX, millY] = [65.5 * T, 12.6 * T];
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
  block(64, 11, 3, 1.4);

  block(0, ROWS - 1, COLS); block(0, 6, 1, ROWS - 6); block(COLS - 1, 6, 1, ROWS - 6);

  const flies = Array.from({ length: 60 }, () => [rand() * wide, 12 * T + rand() * (ROWS - 14) * T, rand() * 9]);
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
    { title: 'Gallery door', icon: 'frame', x: PALACE - 32, y: STEPS + T, w: 64, h: 32 }, { title: 'Front door', icon: 'home', x: mid - 32, y: foot + 2 * T, w: 64, h: 48 }, { title: 'Seed shop', icon: 'carrot-seed', x: shopX - 32, y: shopY + 12, w: 64, h: 24 },
    { title: 'Café door', icon: 'latte', x: CAFE - 32, y: FRONTS + T, w: 64, h: 32 }, { title: 'Pond', icon: 'can', x: seat[0] - 32, y: seat[1] + 12, w: 64, h: 24 }, { title: 'Big field', icon: 'sunflower', x: mid - 32, y: LANE - 24, w: 64, h: 48 },
  );
  return world;
}
