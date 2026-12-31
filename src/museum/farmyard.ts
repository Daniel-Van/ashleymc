import { pixelText, px, random, sheet, type Ctx, type Dir } from './art';
import { LINE, blob, blobs, drawCritter } from './critters';
import { LOTS, ROLES, frogsFor, type Role } from './farm';
import { CROPS } from './garden';
import { icon } from './items';
import { T, box, downDoor, inView, shadow, sign, sprite, stand, type World } from './kit';
import { short, type Life } from './life';
import { cropRows, drawBed, drawTilled } from './soil';
import { play } from './sound';
import { drawJobHat } from './wear';
import { drawShed } from './yard';

const COLS = 44;
const ROWS = 32;
const MID = 22 * T;
const FOOT = 21 * T;
const CRATE = 18.4 * T;

interface Helper { role: Role; k: number; x: number; y: number; dir: Dir; hop: number }

export function buildFarm(life: Life, walker: { x: number; y: number }): World {
  const { farm } = life;
  const wide = COLS * T;
  const [base, ctx] = sheet(wide, ROWS * T);
  const rand = random(21);
  const world: World = {
    name: 'farm', cols: COLS, rows: ROWS, solid: new Uint8Array(COLS * ROWS), base, under: [], things: [], spots: [], over: [], glow: [], start: [MID, ROWS * T - 34],
    zones: [{ title: 'Your farm', icon: 'frog-plant', x: 0, y: 0, w: wide, h: ROWS * T }], doors: [downDoor('garden', MID, ROWS)], soil: (x, y) => farm.owns(x, y),
  };
  const block = (cx: number, cy: number, w = 1, h = 1) => { for (let y = Math.floor(cy); y < cy + h; y++) for (let x = Math.floor(cx); x < cx + w; x++) world.solid[y * COLS + x] = 1; };

  px(ctx, '#9dca86', 0, 0, wide, ROWS * T);
  for (let i = 0; i < 2200; i++) { const [x, y] = [rand() * wide, rand() * ROWS * T]; const c = rand() > 0.5 ? '#add692' : '#8ebd7c'; px(ctx, c, x, y, 1, 3); px(ctx, c, x + 2, y + 1, 1, 2); }
  const wave = (v: number) => Math.sin(v / 7) * 1.5 + Math.sin(v / 3) * 0.8;
  const paved = (x: number, y: number, g: number) => (Math.abs(x - MID) < 19 + wave(y) + g && y > 4 * T) || (Math.abs(y - 22.7 * T) < 14 + wave(x) + g && x > 3 * T && x < 41 * T);
  for (const [grow, color] of [[1.5, '#cb9d7b'], [0, '#eeca95']] as const) for (let y = 0; y < ROWS * T; y++) for (let x = 0; x < wide; x++) if (paved(x, y, grow)) px(ctx, color, x, y);
  for (let i = 0; i < 500; i++) { const [x, y] = [rand() * wide, rand() * ROWS * T]; if (paved(x, y, -5)) px(ctx, rand() > 0.5 ? '#e0b684' : '#f6d8a3', x, y, 3, 2); }
  for (let x = 4; x < wide; x += 25) { blobs(ctx, [[x + 10, 2 * T, 13, 11, '#74ad74']]); blob(ctx, x + 8, 2 * T - 4, 8, 5, '#8fc488'); }
  px(ctx, '#74ad74', 0, 0, wide, 1.6 * T);
  for (let i = 0; i < 160; i++) px(ctx, rand() > 0.5 ? '#8fc488' : '#669e70', rand() * wide, rand() * 1.6 * T, 4, 2);
  for (const x of [0, wide - 14]) for (let y = 2 * T; y < ROWS * T; y += 20) { blobs(ctx, [[x + 7, y + 10, 8, 10, '#74ad74']]); blob(ctx, x + 5, y + 6, 4, 4, '#8fc488'); }
  block(0, 0, COLS, 3); block(0, 3, 1, ROWS - 3); block(COLS - 1, 3, 1, ROWS - 3);

  const [bed, bctx] = sheet(8 * T + 12, 5 * T + 18);
  bctx.translate(6, 9);
  drawBed(bctx, { cx: 0, cy: 0, w: 8, h: 5 }, random(4));
  const wild = sprite(8 * T + 8, 5 * T + 8, (c) => {
    px(c, '#7f9f63', 2, 2, 8 * T + 4, 5 * T + 4); px(c, '#8bb86f', 4, 4, 8 * T, 5 * T);
    for (let i = 0; i < 150; i++) { const [x, y] = [5 + rand() * 122, 8 + rand() * 70]; const color = ['#6fa05c', '#a5cf83', '#5f9150'][i % 3]; px(c, color, x, y - 5, 1, 6); px(c, color, x + 2, y - 7, 1, 8); px(c, color, x + 4, y - 4, 1, 5); }
    for (let i = 0; i < 6; i++) blobs(c, [[14 + rand() * 105, 14 + rand() * 58, 4, 3, '#cdbfca']]);
    for (let x = 0; x < 136; x += 12) for (const y of [0, 84]) { px(c, LINE, x, y, 8, 4); px(c, '#f8eab5', x + 1, y + 1, 6, 2); }
    for (let y = 6; y < 82; y += 12) for (const x of [0, 132]) { px(c, LINE, x, y, 4, 8); px(c, '#f8eab5', x + 1, y + 1, 2, 6); }
  });
  world.under.push((c) => {
    LOTS.forEach(({ cx, cy }, i) => { if (!inView(cx * T - 8, cy * T - 10, 146, 102)) return; if (farm.s.lots.includes(i)) c.drawImage(bed, cx * T - 6, cy * T - 9); else c.drawImage(wild, cx * T - 4, cy * T - 4); });
    drawTilled(c, farm.s.plots);
  });
  LOTS.forEach((lot, i) => {
    const [x, y] = [(lot.cx + lot.w / 2) * T, (lot.cy + 3) * T];
    const mine = () => farm.s.lots.includes(i);
    world.things.push(...cropRows(lot, () => farm.s.plots, walker), {
      y,
      draw(c, t) {
        if (mine() || !inView(x - 50, y - 50, 100, 60)) return;
        const can = life.s.coins >= farm.landPrice(i);
        shadow(c, x - 6, y, 12); px(c, LINE, x - 2, y - 18, 5, 19); px(c, '#b68868', x - 1, y - 18, 3, 18);
        const text = short(farm.landPrice(i)).replace(',', '');
        const lift = can ? Math.round(Math.abs(Math.sin(t * 4)) * 3) : 0;
        sign(c, 'LAND', x, y - 47 - lift, can ? '#d8f0c0' : '#fff4d8', can ? '#2c5a35' : '#7a1f45'); sign(c, text, x + 7, y - 32 - lift, can ? '#fff1ab' : '#fff4d8'); c.drawImage(icon('value'), 8, 8, 9, 9, x - 22 - text.length * 2, y - 29 - lift, 9, 9);
      },
    });
    world.spots.push({
      x, y: y + 11, hit: [x - 30, y - 48, 60, 50], label: () => `Buy land, ${short(farm.landPrice(i))}`, marker: [x, y - 50], reach: 34, off: mine,
      use(p) {
        const lack = farm.landPrice(i) - life.s.coins;
        if (!farm.buyLand(i)) { play('no'); p.tell(`${short(lack)} more coins to go`); return; }
        play('jackpot'); p.burst('leaf', x, y - 20, 40); p.burst('spark', x, y - 20, 30); p.tell('More land');
      },
    });
  });

  drawShed(ctx, 13 * T, FOOT);
  px(ctx, LINE, 13 * T - 20, FOOT - 46, 40, 46); px(ctx, '#c9665c', 13 * T - 19, FOOT - 45, 38, 45);
  for (const side of [-19, 1]) { box(ctx, 13 * T + side, FOOT - 45, 18, 45, '#e07f72'); for (let i = 0; i < 40; i++) px(ctx, '#fffaf0', 13 * T + side + 2 + (i * 13) / 40, FOOT - 43 + i, 2, 1); }
  block(9.6, 17.4, 6.8, 3.6);

  const crate = sprite(48, 26, (c) => { box(c, 0, 0, 48, 26, '#dba878'); for (const y of [8, 17]) px(c, '#a9744f', 1, y, 46, 1); for (const x of [3, 41]) { px(c, '#c48f63', x, 1, 4, 24); px(c, LINE, x + 1, 4, 2, 2); px(c, LINE, x + 1, 20, 2, 2); } });
  world.things.push({
    y: FOOT + 4,
    draw(c) {
      shadow(c, CRATE - 24, FOOT + 4, 48);
      const goods = CROPS.filter((crop) => farm.s.crate[crop]);
      const heap = Math.min(9, Math.ceil(Math.sqrt(farm.crated)));
      for (let i = 0; i < heap; i++) { const row = i < 5 ? 0 : 1; c.drawImage(icon(goods[i % goods.length]), Math.round(CRATE - 24 + (row ? 6 + (i - 5) * 9 : (i * 9))), FOOT - 33 - row * 8, 13, 13); }
      c.drawImage(crate, CRATE - 24, FOOT - 22);
      if (farm.crated) sign(c, short(farm.crated).replace(',', ''), CRATE, FOOT - 17);
    },
  });
  block(17, 20, 3);
  world.spots.push({
    x: CRATE, y: FOOT + 16, hit: [CRATE - 24, FOOT - 46, 48, 52], marker: [CRATE, FOOT - 48], reach: 26,
    label: () => (farm.crated ? `Sell the crate, ${short(farm.crateWorth)}` : 'Crate is empty'),
    use(p) {
      const coins = farm.emptyCrate();
      if (!coins) { p.tell('Picker frogs fill it'); play('no'); return; }
      play('gold'); p.burst('coin', CRATE, FOOT - 20, 34); p.tell(`+${short(coins)} coins`);
    },
  });

  const board = 6 * T;
  const plank = sprite(58, 58, (c) => { for (const x of [5, 48]) { px(c, LINE, x, 6, 5, 52); px(c, '#b68868', x + 1, 6, 3, 51); } box(c, 0, 0, 58, 42, '#c48f63'); px(c, '#eac290', 2, 2, 54, 3); box(c, 9, 6, 40, 33, '#fffaf4'); px(c, '#e8566d', 28, 4, 3, 3); });
  world.things.push({
    y: FOOT,
    draw(c, t) {
      shadow(c, board - 26, FOOT, 52);
      c.drawImage(plank, board - 29, FOOT - 58);
      const { crop, n } = farm.order;
      c.drawImage(icon(crop), board - 8, FOOT - 51); pixelText(c, String(n), board, FOOT - 31, '#7a1f45');
      sign(c, 'ORDERS', board, FOOT - 74);
      if (farm.ready >= n) { const y = FOOT - 92 + Math.round(Math.sin(t * 5) * 2); px(c, LINE, board - 4, y, 9, 16); px(c, '#efc04a', board - 3, y + 1, 7, 14); px(c, LINE, board - 1, y + 3, 3, 6); px(c, LINE, board - 1, y + 10, 3, 3); }
    },
  });
  block(4.3, 20, 3.4);
  world.spots.push({ x: board, y: FOOT + 13, hit: [board - 29, FOOT - 74, 58, 76], label: 'Orders', marker: [board, FOOT - 78], reach: 28, use: (p) => p.panel('order') });

  const hut = 28 * T;
  const house = sprite(92, 76, (c) => {
    blobs(c, [[24, 14, 11, 11, '#93c47d'], [68, 14, 11, 11, '#93c47d'], [46, 46, 42, 29, '#93c47d']]);
    px(c, LINE, 4, 70, 84, 6); px(c, '#7dae69', 5, 66, 82, 9); blob(c, 30, 30, 10, 4, '#b3d99f');
    for (const x of [24, 68]) { blob(c, x, 14, 6, 7, LINE); px(c, '#ffffff', x - 3, 9, 4, 4); }
    px(c, '#ee9aa7', 9, 40, 8, 5); px(c, '#ee9aa7', 75, 40, 8, 5);
    blob(c, 46, 60, 18, 18, LINE); px(c, LINE, 28, 60, 37, 16); blob(c, 46, 60, 16, 16, '#6b3f4e'); px(c, '#6b3f4e', 30, 60, 33, 16); px(c, '#f392a4', 36, 69, 21, 7); px(c, '#f9b7c1', 38, 69, 17, 2);
  });
  world.things.push(stand(hut, FOOT, house, 84), { y: FOOT + 0.5, draw: (c) => sign(c, 'FROGS', hut, FOOT - 48) });
  block(25.4, 18, 5.2, 3);
  world.spots.push({ x: hut, y: FOOT + 14, hit: [hut - 44, FOOT - 76, 88, 78], label: 'Frogs and upgrades', marker: [hut, FOOT - 80], reach: 38, use: (p) => p.panel('farm') });

  const pump = 35.5 * T;
  const well = sprite(44, 48, (c) => { box(c, 0, 26, 44, 22, '#cdbfca'); px(c, '#e5d9e1', 1, 27, 42, 3); for (const y of [34, 41]) px(c, '#a998ab', 1, y, 42, 1); blob(c, 22, 29, 17, 3, '#8acad2'); box(c, 18, 6, 9, 24, '#5b9bd0'); px(c, '#a9d5de', 20, 7, 2, 21); box(c, 25, 11, 13, 6, '#5b9bd0'); px(c, LINE, 34, 16, 4, 5); for (let i = 0; i < 14; i++) px(c, LINE, 19 - i, 6 - Math.floor(i / 4) + 2, 2, 4); });
  world.things.push(stand(pump, FOOT, well));
  block(34, 19.4, 3, 1.6);
  world.spots.push({ x: pump, y: FOOT + 13, hit: [pump - 22, FOOT - 48, 44, 50], label: 'Fill the can', marker: [pump, FOOT - 52], reach: 28, use(p) { life.fill(); play('fill'); p.burst('water', pump, FOOT - 26, 10); p.pop('can', [pump, FOOT - 24]); } });

  const helpers: Helper[] = ROLES.flatMap(({ id }, r) => Array.from({ length: 4 }, (_, k) => ({ role: id, k, x: (25.5 + r * 1.4 + k * 0.4) * T, y: FOOT + 14 + k * 5, dir: 'down' as Dir, hop: 0 })));
  const homes = helpers.map(({ x, y }) => [x, y]);
  let last = 0;
  world.under.push((_, t) => {
    const dt = Math.min(0.1, Math.max(0, t - last));
    last = t;
    helpers.forEach((frog, i) => {
      const count = frogsFor(farm.level(frog.role));
      if (frog.k >= count) return;
      const { cells } = farm.shifts[frog.role];
      let [tx, ty] = homes[i];
      if (frog.role === 'sell') { if (farm.crated && (t + frog.k * 2.5) % 10 < 5) [tx, ty] = [MID + (frog.k % 2 ? 12 : -12), ROWS * T - 30]; else [tx, ty] = [CRATE + 32 + frog.k * 4, FOOT + 6 + frog.k * 8]; }
      else if (cells.length) { const [cx, cy] = cells[Math.floor((frog.k * cells.length) / count)].split(',').map(Number); [tx, ty] = [cx * T + 8 + frog.k, cy * T + 13]; }
      const [dx, dy] = [tx - frog.x, ty - frog.y];
      const far = Math.hypot(dx, dy);
      if (far < 2) { if (frog.hop % 1) frog.hop = Math.min(Math.ceil(frog.hop), frog.hop + dt * 3); if (!cells.length) frog.dir = 'down'; return; }
      const move = Math.min(far, Math.max(70, far * 2.4) * dt);
      frog.x += (dx / far) * move; frog.y += (dy / far) * move; frog.hop += dt * 3;
      frog.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    });
  });
  for (const frog of helpers) world.things.push({
    get y() { return frog.y; },
    draw(c, t) {
      if (frog.k >= frogsFor(farm.level(frog.role)) || !inView(frog.x - 20, frog.y - 50, 40, 56)) return;
      const [x, y] = [Math.round(frog.x), Math.round(frog.y)];
      const lift = Math.round(Math.sin((frog.hop % 1) * Math.PI) * 9);
      drawCritter(c, 'frog', x, y, frog.dir, 0, lift, (t + frog.k + x) % 3.6 < 0.13);
      drawJobHat(c, frog.role, x + (frog.dir === 'left' ? -2 : frog.dir === 'right' ? 2 : 0), y - 20 - lift);
    },
  });

  const rises: { text: string; t: number }[] = [];
  let made = life.s.made;
  let told = 0;
  world.over.push((c, t) => {
    if (life.s.made < made) made = life.s.made;
    if (life.s.made !== made && t - told > 0.9) { if (told) rises.push({ text: `+${short(life.s.made - made).replace(',', '')}`, t }); made = life.s.made; told = t; }
    if (!told) told = t;
    while (rises.length && t - rises[0].t > 1.4) rises.shift();
    for (const { text, t: from } of rises) { const y = Math.round(FOOT - 50 - (t - from) * 22); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pixelText(c, text, CRATE + dx, y + dy, LINE); pixelText(c, text, CRATE, y, '#ffd95a'); }
  });

  for (let x = 1; x < COLS - 1; x++) {
    if (x === 21 || x === 22) continue;
    const y = (ROWS - 1) * T + 10;
    px(ctx, LINE, x * T, y - 12, 16, 4); px(ctx, '#f8eab5', x * T, y - 11, 16, 2); px(ctx, LINE, x * T + 5, y - 17, 6, 18); px(ctx, '#f8eab5', x * T + 6, y - 16, 4, 16);
    block(x, ROWS - 1);
  }
  const gate = (c: Ctx) => { for (const x of [MID - 19, MID + 15]) { px(c, LINE, x, (ROWS - 2) * T, 5, 32); px(c, '#b68868', x + 1, (ROWS - 2) * T + 1, 3, 31); blobs(c, [[x + 2, (ROWS - 2) * T - 2, 3, 3, '#93c47d']]); } };
  world.things.push({ y: (ROWS - 1) * T, draw: gate });
  for (let i = 0; i < 80; i++) {
    const [x, y] = [T + rand() * (wide - 2 * T), 9.4 * T + rand() * 20 * T];
    if (paved(x, y, 6) || y > 16 * T && y < 21.4 * T || LOTS.some(({ cx, cy, w, h }) => x > (cx - 0.8) * T && y > (cy - 1) * T && x < (cx + w + 0.6) * T && y < (cy + h + 0.8) * T)) continue;
    const c = ['#f2849e', '#f8eab5', '#efd069', '#9399d8'][Math.floor(rand() * 4)];
    px(ctx, '#7fb279', x + 1, y + 2, 1, 3); px(ctx, c, x, y, 3, 1); px(ctx, c, x + 1, y - 1, 1, 3); px(ctx, '#b78826', x + 1, y);
  }
  return world;
}
