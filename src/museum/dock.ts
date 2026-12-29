import { pixelText, pixelate, px, sheet, textWidth, type Ctx } from './art';
import { ECLIPSE, ODDS, TIERS } from './cards';
import { LINE, blob } from './critters';
import { CALM, T, bench, box, downDoor, drawFloor, drawOpening, drawRug, drawStrip, drawTiles, drawWall, frontDoor, heart, inView, plant, shadow, shine, sign, sprite, stand, type MuseumData, type World } from './kit';
import { short, type Life } from './life';
import { play, tock } from './sound';
import { FINISH, FOIL, RAIN } from './table';

const HIGH = 8;
const FOOT = HIGH * T;
const ROWS = 19;
const [WHEEL, BELT] = [{ cx: 1, wide: 16 }, { cx: 18, wide: 26 }];
const HALL = BELT.cx + BELT.wide + 1;
const SLOT = 64;
const BELT_Y = 152;
const STEP = 74;
const TURN = Math.PI * 2;
const SPIN = 5;

export interface Dock { world: World; spin(won: boolean): Promise<void> }

function tall(c: Ctx, x: number, w: number, wall: string) {
  drawWall(c, x, 3 * T, w, wall);
  c.save(); c.beginPath(); c.rect(x, 0, w, 62); c.clip();
  drawWall(c, x, 0, w, wall);
  c.restore();
}

function crate(c: Ctx, x: number, y: number, lit: boolean) {
  if (lit) for (let i = 3; i > 0; i--) { c.globalAlpha = 0.16; px(c, '#fff1ab', x - i * 2, y - i * 2, 34 + i * 4, 30 + i * 4); c.globalAlpha = 1; }
  c.drawImage(CRATE, x, y);
}
const CRATE = sprite(34, 34, (c) => {
  box(c, 0, 4, 34, 30, '#d9a066');
  for (let i = 0; i < 5; i++) { px(c, '#ecbf88', 1, 5 + i * 6, 32, 1); if (i) px(c, '#a87245', 1, 4 + i * 6, 32, 1); }
  for (const x of [1, 27]) { px(c, '#c48850', x, 5, 6, 28); px(c, '#ecbf88', x, 5, 1, 28); px(c, '#8f5f3e', x + 5, 5, 1, 28); }
  px(c, '#fff4d8', 10, 14, 14, 11); heart(c, '#d6566d', 17, 19);
  px(c, '#b5425c', 16, 4, 3, 7); blob(c, 13, 3, 3, 2, '#d6566d'); blob(c, 21, 3, 3, 2, '#d6566d'); px(c, '#b5425c', 16, 2, 3, 3);
});

function board(c: Ctx, x: number, y: number, w: number, h: number) {
  box(c, x, y, w, h, '#c48f63'); px(c, '#e3b07c', x + 1, y + 1, w - 2, 1); px(c, LINE, x + 3, y + 3, w - 6, h - 6); px(c, '#4a2436', x + 4, y + 4, w - 8, h - 8);
}

const BIG = { w: 46, h: 36 };
export function frameCard(art: HTMLCanvasElement, tier: number) {
  const [w, h] = [art.width, art.height];
  return sprite(w + 10, h + 10, (c) => {
    px(c, LINE, 0, 1, w + 10, h + 8); px(c, LINE, 1, 0, w + 8, h + 10);
    px(c, FINISH[tier], 1, 1, w + 8, h + 8);
    if (tier === 5) for (let v = 0; v < h + 8; v++) for (let u = 0; u < w + 8; u++) px(c, FOIL[Math.floor((u + v * 0.6) / 5) % 6], 1 + u, 1 + v);
    if (tier === 6) for (let i = 0; i < w + 8; i++) px(c, RAIN[Math.floor((i / (w + 8)) * 5)], 1 + i, 1, 1, h + 8);
    if (tier === 8) { px(c, '#dcab42', 1, 1, w + 8, 1); px(c, '#dcab42', 1, h + 8, w + 8, 1); px(c, '#dcab42', 1, 1, 1, h + 8); px(c, '#dcab42', w + 8, 1, 1, h + 8); }
    else { px(c, 'rgb(255 255 255 / .6)', 1, 1, w + 8, 1); px(c, 'rgb(40 10 20 / .25)', 1, h + 8, w + 8, 1); }
    if (tier === 6 || tier === 7) for (const [x, y] of [[2, 2], [w + 6, 2], [2, h + 6], [w + 6, h + 6]]) px(c, '#dcab42', x, y, 2, 2);
    px(c, LINE, 4, 4, w + 2, h + 2);
    c.drawImage(art, 5, 5);
  });
}
function glint(c: Ctx, rect: [number, number, number, number], tier: number, t: number) {
  const [x, y, w, h] = rect;
  if (tier < 2 || !inView(x - 20, y - 20, w + 40, h + 40)) return;
  const time = CALM.matches ? 1 : t;
  if (tier === ECLIPSE) {
    const [mx, my] = [x + w / 2, y + h / 2];
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * TURN;
      const far = 5 + ((i * 7) % 4) * 2 + Math.round(Math.sin(time * 4 + i * 2) * 2);
      for (let q = 0; q < far; q += 2) px(c, q < 3 ? 'rgb(255 220 130 / .5)' : 'rgb(240 134 47 / .4)', mx + Math.cos(a) * (w / 2 + q), my + Math.sin(a) * (h / 2 + q), 2, 2);
    }
    c.restore();
  }
  if (tier === 5 || tier === 6 || tier === ECLIPSE) {
    c.save(); c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2); c.clip(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = tier === 5 ? 0.34 : tier === 6 ? 0.2 : 0.12;
    for (let v = -h; v < w + h; v += 4) { c.fillStyle = (tier === 5 ? FOIL : RAIN)[(((Math.floor(v / 4 + time * 5)) % 5) + 5) % 5]; for (let q = 0; q < h; q += 2) c.fillRect(x + v - q + h / 2, y + q, 4, 2); }
    c.restore();
  }
  c.globalAlpha = tier < 4 ? 0.45 : 0.75;
  shine(c, rect, time);
  c.globalAlpha = 1;
}

export function buildDock(data: MuseumData, pixels: Map<string, HTMLCanvasElement>, life: Life, hooks: { crate?(): void; card?(piece: string, tier: number): void }): Dock {
  const { pieces } = data;
  const { cards } = life;
  const across = Math.max(6, Math.ceil(pieces.length / 2));
  const hallWide = Math.ceil((across * SLOT + 32) / T);
  const COLS = HALL + hallWide + 1;
  const [base, ctx] = sheet(COLS * T, ROWS * T);
  const mid = BELT.cx * T + (BELT.wide * T) / 2;
  const world: World = {
    name: 'dock', cols: COLS, rows: ROWS, solid: new Uint8Array(COLS * ROWS).fill(1), base, under: [], things: [], spots: [], over: [], glow: [], start: [mid, ROWS * T - 34],
    zones: [], doors: [downDoor('shop', mid, ROWS)],
  };
  const fill = (value: number, x: number, y: number, w: number, h: number) => {
    for (let cy = Math.floor(y / T); cy < Math.ceil((y + h) / T); cy++) for (let cx = Math.floor(x / T); cx < Math.ceil((x + w) / T); cx++) world.solid[cy * COLS + cx] = value;
  };
  const room = (title: string, icon: string, cx: number, wide: number, wall: string) => {
    const [x, w] = [cx * T, wide * T];
    const h = (ROWS - 1 - HIGH) * T;
    tall(ctx, x, w, wall);
    fill(0, x, FOOT, w, h);
    world.zones.push({ title, icon, x, y: FOOT, w, h });
    return { x, w, h, cx: x + w / 2 };
  };
  const wheel = room('Lucky wheel', 'sticker-star', WHEEL.cx, WHEEL.wide, 'pink');
  const belt = room('Crates', 'order', BELT.cx, BELT.wide, 'timber');
  const hall = room('Your wall', 'frame', HALL, hallWide, 'green');
  drawTiles(ctx, wheel.x, FOOT, wheel.w, wheel.h, '#fbeadd', '#f4d5cf', '#e3bdb8');
  drawFloor(ctx, belt.x, FOOT, belt.w, belt.h, 4);
  drawFloor(ctx, hall.x, FOOT, hall.w, hall.h, 8);
  const pot = (x: number, y: number, color: string) => { world.things.push(plant(x, y, color)); fill(1, x - 6, y - 12, 12, 10); };

  drawRug(ctx, mid, BELT_Y + 30, (ROWS - 1) * T - BELT_Y - 30, 'timber');
  world.glow.push({ x: mid, y: 120, r: 120, on: () => true });
  const bulbs = Array.from({ length: Math.floor(belt.w / 24) }, (_, i) => belt.x + 14 + i * 24).filter((x) => Math.abs(x - mid) > 66);
  const [low, high, till] = [belt.x + 24, mid - 62, belt.x + belt.w - 116];
  board(ctx, till, 22, 92, 80);
  pixelText(ctx, 'CRATES', till + 46, 40, '#fff4d8');
  board(ctx, low, 22, 92, 80);
  board(ctx, high, 3, 124, 101);
  pixelText(ctx, 'LAST CARD', high + 62, 9, '#ffd95a');
  TIERS.forEach((name, i) => {
    const y = 18 + i * 9;
    px(ctx, FINISH[i], high + 8, y, 5, 7);
    pixelText(ctx, ODDS[i].toUpperCase(), high + 94, y, i === ECLIPSE ? '#ffd95a' : '#fff4d8');
    pixelText(ctx, name.toUpperCase(), high + 18 + textWidth(name.toUpperCase()) / 2, y, i === ECLIPSE ? '#ffd95a' : '#e8b9a8');
  });
  world.under.push((c, t) => {
    if (!inView(belt.x, 0, belt.w, FOOT)) return;
    const { price, sure, way } = cards;
    c.save(); c.translate(till + 46, 58); c.scale(2, 2); pixelText(c, price ? short(price) : way === 'bar' ? '1 BAR' : 'FREE', 0, 0, way === 'free' || way === 'due' ? '#b6dd90' : '#ffd95a'); c.restore();
    if (sure) { pixelText(c, 'ECLIPSE', low + 46, 34, '#ffd95a'); pixelText(c, 'WITHIN', low + 46, 50, '#fff4d8'); c.save(); c.translate(low + 46, 62); c.scale(2, 2); pixelText(c, String(sure), 0, 0, '#ffd95a'); c.restore(); pixelText(c, sure > 1 ? 'CRATES' : 'CRATE', low + 46, 82, '#fff4d8'); }
    else { pixelText(c, 'ECLIPSES', low + 46, 40, '#ffd95a'); c.save(); c.translate(low + 46, 54); c.scale(2, 2); pixelText(c, String(cards.s.eclipses.length), 0, 0, '#fff4d8'); c.restore(); pixelText(c, `OF ${pieces.length}`, low + 46, 76, '#fff4d8'); }
    bulbs.forEach((x, i) => { px(c, LINE, x - 1, 9, 4, 5); px(c, CALM.matches || Math.sin(t * 3 + i * 2) > 0 ? '#ffe28a' : '#f0a94c', x, 10, 2, 3); });
  });
  const ends = [belt.x + 4, belt.x + belt.w - 60];
  for (const x of ends) { px(ctx, LINE, x, 104, 56, 72); px(ctx, '#f6dea9', x + 1, 105, 54, 70); px(ctx, LINE, x + 5, 109, 46, 66); px(ctx, '#2d1a26', x + 6, 110, 44, 64); }
  const many = Math.ceil((belt.w + STEP * 2) / STEP);
  world.things.push({
    y: BELT_Y + 24,
    draw(c, t) {
      if (!inView(belt.x, 90, belt.w, 100)) return;
      const run = CALM.matches ? 20 : t * 13;
      const [x0, x1] = [belt.x + 10, belt.x + belt.w - 10];
      c.fillStyle = 'rgb(70 30 40 / .25)'; c.fillRect(x0, BELT_Y + 23, x1 - x0, 4);
      px(c, LINE, x0, BELT_Y - 4, x1 - x0, 28); px(c, '#8a5a68', x0, BELT_Y - 3, x1 - x0, 15); px(c, '#a8737f', x0, BELT_Y - 3, x1 - x0, 1);
      for (let x = x0 + (Math.floor(run) % 16); x < x1; x += 16) px(c, '#74485a', x, BELT_Y - 2, 2, 13);
      px(c, '#efc04a', x0, BELT_Y + 11, x1 - x0, 2); px(c, '#6b4152', x0, BELT_Y + 13, x1 - x0, 10);
      for (let x = x0 + 8; x < x1 - 4; x += 20) { blob(c, x, BELT_Y + 18, 3, 3, LINE); blob(c, x, BELT_Y + 18, 2, 2, '#efc04a'); }
      c.save(); c.beginPath(); c.rect(x0 + 2, 90, x1 - x0 - 4, 80); c.clip();
      for (let i = 0; i < many; i++) {
        const x = Math.round(belt.x - STEP + ((i * STEP + run) % (many * STEP)));
        const near = Math.abs(x + 17 - mid) < STEP / 2;
        const jump = near && !CALM.matches && (t * 1.6) % 1.5 < 0.35 ? 1 + (Math.floor(t * 18) % 2) : 0;
        crate(c, x, BELT_Y - 28 - jump, near);
      }
      c.restore();
      for (const x of ends) for (let i = 0; i < 11; i++) { const sway = CALM.matches ? 0 : Math.round(Math.sin(t * 2 + i) * 0.7); px(c, i % 2 ? '#d6566d' : '#fff4d8', x + 6 + i * 4, 110, 4, 14 + (i % 2) + sway); px(c, LINE, x + 6 + i * 4, 124 + (i % 2) + sway, 4, 1); }
    },
  });
  fill(1, belt.x, FOOT, belt.w, 3 * T);
  const label = () => ({ due: 'Open your crate', free: 'Open your free crate', bar: 'Open a crate, 1 gold bar', gold: `Open a crate, ${short(cards.price)}` })[cards.way];
  for (const dx of [0, -40, 40, -80, 80, -120, 120]) world.spots.push({
    x: mid + dx, y: BELT_Y + 40, hit: [belt.x + 60, BELT_Y - 36, belt.w - 120, 62], label, marker: [mid, BELT_Y - 34], reach: 24,
    use(p) {
      const lack = cards.price - life.s.coins;
      if (lack > 0) { play('no'); p.tell(life.unlooked.length ? 'Look at a painting for a gold bar' : `${short(lack)} more coins to go`); return; }
      hooks.crate?.();
    },
  });

  const prize = pieces.find((p) => pixels.has(p.id));
  const small = (id: string, w: number, h: number) => {
    const art = pixels.get(id)!;
    const k = Math.min(w / art.width, h / art.height, 1);
    return pixelate(art as unknown as HTMLImageElement, Math.max(1, Math.round(art.width * k)), Math.max(1, Math.round(art.height * k)));
  };
  if (prize) {
    const [x, y] = [mid - 132, 262];
    const card = frameCard(small(prize.id, 30, 30), ECLIPSE);
    const at: [number, number, number, number] = [Math.round(x - card.width / 2), y - 26 - card.height, card.width, card.height];
    world.things.push({
      y,
      draw(c, t) {
        shadow(c, x - 28, y, 56);
        box(c, x - 26, y - 20, 52, 20, '#8c3049'); px(c, '#efc04a', x - 25, y - 19, 50, 2); px(c, '#efc04a', x - 25, y - 3, 50, 2); pixelText(c, 'ECLIPSE', x, y - 14, '#fff4d8');
        px(c, '#4a2436', x - 24, y - 76, 48, 56);
        c.drawImage(card, at[0], at[1]); glint(c, at, ECLIPSE, t);
        c.fillStyle = 'rgb(220 240 255 / .14)'; c.fillRect(x - 24, y - 76, 48, 56);
        c.fillStyle = 'rgb(255 255 255 / .3)'; for (let i = 0; i < 34; i++) c.fillRect(x + 14 - Math.floor(i * 0.7), y - 72 + i, 4, 1);
        for (const side of [x - 26, x + 24]) { px(c, LINE, side, y - 78, 2, 58); }
        px(c, LINE, x - 27, y - 80, 54, 4); px(c, '#efc04a', x - 26, y - 79, 52, 2);
      },
    });
    fill(1, x - 26, y - 14, 52, 12);
    world.glow.push({ x, y: y - 48, r: 70, on: () => true });
    world.spots.push({ x, y: y + 11, hit: [x - 28, y - 82, 56, 84], label: 'Look at the Eclipse', marker: [x, y - 84], reach: 24, use: () => hooks.card?.(prize.id, ECLIPSE) });
  }
  world.things.push(bench(mid + 108, 256, '#d6566d'));
  fill(1, mid + 110, 244, 44, 10);
  world.spots.push({ x: mid + 132, y: 268, hit: [mid + 108, 240, 48, 18], label: 'Sit on the bench', marker: [mid + 132, 222], use(p) { p.rest({ x: mid + 132, y: 253, z: 257, dir: 'down', cut: 36, off: [mid + 132, 268] }); play('soft'); } });
  pot(belt.x + 14, 282, '#d6758c'); pot(belt.x + belt.w - 14, 282, '#d6758c');

  const [wx, wy, R] = [wheel.cx, 60, 44];
  let turn = { from: 0.9, to: 0.9, at: -99, notch: 0 };
  let won: boolean | null = null;
  const angle = (now: number) => { const k = CALM.matches ? 1 : Math.min(1, (now - turn.at) / SPIN); return turn.from + (turn.to - turn.from) * (1 - (1 - k) ** 3.2); };
  world.under.push((c, t) => {
    if (!inView(wheel.x, 0, wheel.w, FOOT)) return;
    const now = performance.now() / 1000;
    const spin = angle(now);
    const notch = Math.floor(spin / (TURN / 10));
    if (notch !== turn.notch) { turn.notch = notch; if (now - turn.at < SPIN) tock(); }
    const busy = now - turn.at < SPIN;
    blob(c, wx, wy + 2, R + 7, R + 7, 'rgb(90 30 60 / .3)'); blob(c, wx, wy, R + 6, R + 6, LINE); blob(c, wx, wy, R + 5, R + 5, '#efc04a');
    for (let y = -R; y <= R; y += 2) {
      const half = Math.floor(Math.sqrt(R * R - y * y) / 2) * 2;
      for (let x = -half; x < half; x += 2) {
        const a = (((Math.atan2(y, x) - spin) % TURN) + TURN) % TURN;
        const s = Math.floor(a / (TURN / 10));
        c.fillStyle = s < 2 ? (won && Math.floor(t * 3) % 2 ? '#fffaf0' : RAIN[Math.floor((Math.hypot(x, y) / 8 + (CALM.matches ? 0 : t * 3)) % 5)]) : s % 2 ? '#74324b' : '#8c3f5c';
        c.fillRect(wx + x, wy + y, 2, 2);
      }
    }
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TURN; px(c, (Math.floor(CALM.matches ? 0 : t * (busy ? 5 : 2.5)) + i) % 2 ? '#fff6c9' : '#d6566d', wx - 1 + Math.cos(a) * (R + 3), wy - 1 + Math.sin(a) * (R + 3), 2, 2); }
    blob(c, wx, wy, 9, 9, LINE); blob(c, wx, wy, 8, 8, '#fff4d8'); heart(c, '#d6566d', wx, wy);
    for (let i = 0; i < 10; i++) { const w = Math.max(1, 13 - i - (i % 2)); px(c, LINE, wx - Math.floor(w / 2) - 1, wy - R - 9 + i, w + 2, 2); px(c, '#fff4d8', wx - Math.floor(w / 2), wy - R - 9 + i, w, 1); }
  });
  world.glow.push({ x: wx, y: wy, r: 90, on: () => true });
  const desk = sprite(132, 34, (c) => { box(c, 0, 0, 132, 34, '#8c3049'); px(c, '#fff4d8', 1, 1, 130, 7); px(c, '#ecd3ac', 1, 7, 130, 2); px(c, '#efc04a', 1, 30, 130, 2); pixelText(c, 'FUSE THREE', 66, 15, '#fff4d8'); });
  world.things.push(stand(wx, FOOT + 30, desk));
  fill(1, wx - 64, FOOT, 128, 2 * T);
  sign(ctx, '1 IN 5', wx - 92, 34); sign(ctx, 'ONE UP', wx + 92, 34);
  const busy = () => performance.now() / 1000 - turn.at < SPIN + 0.6;
  for (const dx of [0, -44, 44]) world.spots.push({ x: wx + dx, y: FOOT + 45, hit: [wx - 66, wy - R - 8, 132, 134], label: 'Fuse three cards', marker: [wx, FOOT - 8], reach: 24, off: busy, use: (p) => p.panel('fuse') });
  for (const x of [wx - 60, wx + 60]) { world.things.push(bench(x - 24, 236, '#d6758c')); fill(1, x - 22, 224, 44, 10); world.spots.push({ x, y: 248, hit: [x - 24, 220, 48, 18], label: 'Sit on the bench', marker: [x, 202], use(p) { p.rest({ x, y: 233, z: 237, dir: 'down', cut: 36, off: [x, 248] }); play('soft'); } }); }
  pot(wheel.x + 14, FOOT + 26, '#efc269'); pot(wheel.x + 14, 282, '#efc269');

  drawRug(ctx, hall.cx, FOOT + 42, wheel.h - 42, 'green');
  const slots = pieces.map((piece, i) => {
    const [col, row] = [i % across, Math.floor(i / across)];
    return { piece, x: Math.round(hall.cx + (col - (across - 1) / 2) * SLOT), y: row ? 90 : 36, side: row ? 12 : -12 };
  });
  const frames = new Map<string, HTMLCanvasElement>();
  const framed = (id: string, tier: number) => {
    const name = `${id}/${tier}`;
    if (!frames.has(name)) frames.set(name, frameCard(small(id, BIG.w, BIG.h), tier));
    return frames.get(name)!;
  };
  world.under.push((c, t) => {
    for (const { piece, x, y } of slots) {
      if (!inView(x - 40, y - 40, 80, 80)) continue;
      const tier = pixels.has(piece.id) ? cards.best(piece.id) : -1;
      if (tier >= 0) {
        const art = framed(piece.id, tier);
        const rect: [number, number, number, number] = [Math.round(x - art.width / 2), Math.round(y - art.height / 2), art.width, art.height];
        c.fillStyle = 'rgb(40 50 40 / .25)'; c.fillRect(rect[0] + 2, rect[1] + 3, art.width, art.height);
        c.drawImage(art, rect[0], rect[1]);
        glint(c, rect, tier, t + x);
        continue;
      }
      c.fillStyle = 'rgb(40 60 50 / .3)'; c.fillRect(x - 18, y - 20, 36, 40);
      c.globalAlpha = CALM.matches ? 0.8 : 0.7 + Math.sin(t * 2.5 + x) * 0.3;
      for (let v = 0; v < 36; v += 4) for (const e of [-20, 19]) px(c, '#fff1ab', x - 18 + v, y + e, 2, 1);
      for (let v = 0; v < 40; v += 4) for (const e of [-18, 17]) px(c, '#fff1ab', x + e, y - 20 + v, 1, 2);
      for (const [a, b, w, h] of [[-4, -8, 8, 2], [-5, -7, 2, 3], [3, -7, 2, 5], [0, -3, 4, 2], [-1, -2, 2, 4], [-1, 4, 2, 2]]) px(c, '#fff1ab', x + a, y + b, w, h);
      c.globalAlpha = 1;
    }
  });
  world.over.push((c) => { if (inView(hall.cx - 50, 100, 100, 40)) sign(c, `${cards.hung} OF ${pieces.length}`, hall.cx, 114); });
  for (const { piece, x, y, side } of slots) world.spots.push({
    x: x + side, y: FOOT + 13, hit: [x - 28, y - 26, 56, 52], marker: [x, y - 28], reach: 22,
    label: () => { const best = cards.best(piece.id); return `See ${piece.title}, ${TIERS[best]}`; },
    off: () => cards.best(piece.id) < 0,
    use: () => hooks.card?.(piece.id, cards.best(piece.id)),
  });
  world.glow.push(...Array.from({ length: Math.ceil(across / 2) }, (_, i) => ({ x: hall.x + 80 + i * 128, y: 64, r: 90, on: () => true })));
  for (let x = hall.x + 84; x < hall.x + hall.w - 40; x += 128) {
    if (Math.abs(x - hall.cx) < 52) continue;
    world.things.push(bench(x - 24, 236, '#8d9cd6'));
    fill(1, x - 22, 224, 44, 10);
    world.spots.push({ x, y: 248, hit: [x - 24, 220, 48, 18], label: 'Sit on the bench', marker: [x, 202], use(p) { p.rest({ x, y: 233, z: 237, dir: 'down', cut: 36, off: [x, 248] }); play('soft'); } });
  }
  pot(hall.x + 14, 282, '#f392a4'); pot(hall.x + hall.w - 14, 282, '#f392a4');

  drawStrip(ctx, 0, 0, ROWS * T); drawStrip(ctx, COLS - 1, 0, ROWS * T);
  for (const [cx, text] of [[HALL - 1, 'YOUR WALL'], [BELT.cx - 1, 'WHEEL']] as const) {
    drawStrip(ctx, cx, 0, 7 * T);
    drawOpening(ctx, cx, 7, ROWS - 1);
    fill(0, cx * T, 12 * T, T, 3 * T);
    world.over.push((c) => sign(c, text, cx * T + 8, 12 * T - 50));
  }
  frontDoor(world, ctx, '#8c3049', '#d6758c');
  fill(0, mid - 16, (ROWS - 1) * T, 32, T);

  return {
    world,
    async spin(win) {
      won = null;
      const now = performance.now() / 1000;
      const from = angle(now) % TURN;
      const part = TURN / 5;
      const a = win ? 0.04 + Math.random() * (part - 0.08) : part + 0.04 + Math.random() * (TURN - part - 0.08);
      const rest = (((-Math.PI / 2 - a - from) % TURN) + TURN) % TURN;
      turn = { from, to: from + rest + TURN * 6, at: now, notch: turn.notch };
      play('fill');
      await new Promise((r) => setTimeout(r, CALM.matches ? 300 : SPIN * 1000 + 350));
      won = win;
    },
  };
}
