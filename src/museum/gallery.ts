import { pixelText, px, sheet, textWidth, type Ctx } from './art';
import { LINE, blob } from './critters';
import { icon } from './items';
import { CALM, T, box, downDoor, drawStrip, frame, frameAt, frontDoor, inView, priceTag, shadow, sign, sprite, stand, type MuseumData, type Piece, type World } from './kit';
import { short, type Life } from './life';
import { LOTUS, LOTUS_JAR, PALE_LOTUS, drawGarland, drawSilk } from './lotus';

const COLS = 56;
const [TALL, FAR, PITCH, PORCH] = [8, 15, 13, 9];
const [W, H, FOOT] = [176, 212, 200];
const MID = W / 2;
const SHAFT = 138;
const BUILD = 1.6;
const [GOLD, SHINE, DEEP] = ['#efc04a', '#fff1ab', '#c98a2b'];

// Even rows from the door to the far end, where the dearest one or two stand.
export function hallRows(n: number) {
  const top = n % 2 ? 1 : Math.min(2, n);
  const rest = n - top;
  return [...(rest % 4 ? [2] : []), ...Array.from({ length: Math.floor(rest / 4) }, () => 4), top];
}
const ACROSS: Record<number, number[]> = { 0: [], 1: [0], 2: [-9, 9], 4: [-21, -9, 9, 21] };

const rise = (grade: number) => (grade >= 7 ? 40 : grade >= 3 ? 32 : 24);
const size = (grade: number): [number, number] => [62 + (grade - 1) * 5, 54 + (grade - 1) * 4];

function column(c: Ctx, x: number, foot: number, h: number, gold: boolean) {
  const [main, light, mid, dark] = gold ? [GOLD, SHINE, '#e0a83c', DEEP] : ['#f7ecf5', '#ffffff', '#dccbe4', '#cbb5d8'];
  px(c, LINE, x - 6, foot - h + 6, 13, h - 12); px(c, main, x - 5, foot - h + 6, 11, h - 12); px(c, light, x - 3, foot - h + 6, 2, h - 12); px(c, mid, x + 1, foot - h + 6, 1, h - 12); px(c, dark, x + 3, foot - h + 6, 3, h - 12);
  for (const y of [foot - h, foot - 8]) { px(c, LINE, x - 9, y, 19, 8); px(c, gold ? SHINE : '#fffaf4', x - 8, y + 1, 17, 6); px(c, GOLD, x - 8, y + 4, 17, 2); }
}

function platform(c: Ctx, half: number, foot: number, deep: number, lip: number, gold: boolean) {
  px(c, LINE, MID - half - 1, foot - deep - 1, half * 2 + 2, deep + 1);
  px(c, '#fbf3f8', MID - half, foot - deep, half * 2, deep - lip); px(c, '#ffffff', MID - half, foot - deep, half * 2, 1);
  for (let x = -half + 16; x < half; x += 16) px(c, '#e6d8ea', MID + x, foot - deep + 1, 1, deep - lip - 1);
  px(c, gold ? GOLD : '#dccbe4', MID - half, foot - lip, half * 2, lip - 1); px(c, gold ? SHINE : '#f1e6f3', MID - half, foot - lip, half * 2, 1);
}

function curtain(c: Ctx, foot: number) {
  const [left, top] = [MID - 57, foot - SHAFT + 2];
  px(c, '#6f2440', left, top, 114, SHAFT - 34);
  for (let x = 0; x < 114; x += 10) { px(c, '#8c2f50', left + x, top, 5, SHAFT - 34); px(c, '#a83f62', left + x + 1, top, 1, SHAFT - 34); }
  for (let i = 0; i < 4; i++) for (let x = 0; x < 28; x++) {
    const deep = 8 + Math.round(Math.sin((x / 27) * Math.PI) * 9);
    px(c, '#b5304c', left + 1 + i * 28 + x, top, 1, deep); px(c, '#d6566d', left + 1 + i * 28 + x, top, 1, 3); px(c, GOLD, left + 1 + i * 28 + x, top + deep, 1, 2);
  }
}

function crown(c: Ctx, foot: number, grade: number) {
  const y = foot - SHAFT;
  if (grade >= 8) {
    for (let i = 0; i < 26; i++) { const half = Math.round(48 * Math.sqrt(1 - ((i / 27) ** 2))); px(c, LINE, MID - half - 1, y - 9 - i, half * 2 + 2); px(c, i % 9 > 7 ? DEEP : GOLD, MID - half, y - 9 - i, half * 2); px(c, SHINE, MID - half + 5, y - 9 - i, Math.max(2, half / 4)); }
    for (const [at, half] of [[-34, 6], [-38, 4], [-42, 3], [-48, 1]]) { px(c, LINE, MID - half - 1, y + at - 1, half * 2 + 3, 6); px(c, GOLD, MID - half, y + at, half * 2 + 1, 5); }
    for (const x of [-76, 76]) for (const [at, half] of [[-13, 5], [-18, 3], [-24, 1]]) { px(c, LINE, MID + x - half - 1, y + at - 1, half * 2 + 3, 7); px(c, GOLD, MID + x - half, y + at, half * 2 + 1, 6); }
    c.drawImage(LOTUS, MID - 8, y - 26);
  } else if (grade >= 6) {
    for (let i = 0; i < 24; i++) { const half = 82 - i * 3.3; px(c, LINE, MID - half - 1, y - 9 - i, half * 2 + 2); px(c, i < 3 ? GOLD : '#fbf3f8', MID - half, y - 9 - i, half * 2); px(c, GOLD, MID - half, y - 9 - i, 5); px(c, GOLD, MID + half - 5, y - 9 - i, 5); }
    c.drawImage(LOTUS, MID - 8, y - 26);
  }
  if (grade < 5) return;
  const half = grade >= 6 ? 86 : 74;
  box(c, MID - half, y - 9, half * 2, 11, grade >= 8 ? GOLD : '#fffaf4'); px(c, grade >= 8 ? SHINE : GOLD, MID - half + 1, y - 4, half * 2 - 2, 2);
  for (let x = -half + 8; x < half - 4; x += 12) px(c, grade >= 8 ? DEEP : '#dccbe4', MID + x, y - 7, 4, 2);
}

const back = (grade: number) => sprite(W, H, (c) => {
  const gold = grade >= 8;
  platform(c, 80, FOOT, 44, 7, gold);
  if (grade >= 3) platform(c, 70, FOOT - 9, 33, 7, gold);
  if (grade >= 6) for (const x of [-79, 79]) column(c, MID + x, FOOT - 20, SHAFT - 20, gold);
  if (grade >= 5) curtain(c, FOOT);
  crown(c, FOOT, grade);
  if (grade >= 4) for (const x of [-65, 65]) column(c, MID + x, FOOT - 10, SHAFT - 10, gold);
  const [top, wide] = [FOOT - rise(grade), grade >= 3 ? 27 : 19];
  const low = FOOT - (grade >= 3 ? 14 : 8);
  px(c, LINE, MID - wide + 3, top, wide * 2 - 6, low - top); px(c, gold ? '#e0a83c' : '#e2d3e6', MID - wide + 4, top, wide * 2 - 8, low - top - 1); px(c, gold ? SHINE : '#fbf3f8', MID - wide + 6, top, 3, low - top - 1);
  for (const y of [top - 1, low - 5]) { px(c, LINE, MID - wide, y, wide * 2, 6); px(c, grade >= 3 ? GOLD : '#f7ecf5', MID - wide + 1, y + 1, wide * 2 - 2, 4); }
});

const front = (grade: number) => sprite(W, H, (c) => {
  if (grade >= 7) {
    blob(c, MID, FOOT - 13, 58, 14, LINE); blob(c, MID, FOOT - 13, 57, 13, grade >= 8 ? GOLD : '#dcc6d2'); blob(c, MID, FOOT - 17, 57, 12, grade >= 8 ? SHINE : '#fbf3f8'); blob(c, MID, FOOT - 17, 51, 9, '#78b6c5'); blob(c, MID, FOOT - 16, 49, 8, '#8acad2');
    box(c, MID - 15, FOOT - 42, 30, 25, grade >= 8 ? GOLD : '#fbf3f8'); px(c, grade >= 8 ? SHINE : '#ffffff', MID - 12, FOOT - 41, 3, 23); px(c, GOLD, MID - 14, FOOT - 27, 28, 3);
    for (const [x, art] of [[-38, LOTUS], [22, PALE_LOTUS]] as const) c.drawImage(art, MID + x, FOOT - 23);
  } else if (grade >= 3) {
    px(c, '#b5304c', MID - 13, FOOT - 16, 26, 28); px(c, GOLD, MID - 11, FOOT - 16, 1, 28); px(c, GOLD, MID + 10, FOOT - 16, 1, 28); px(c, '#8c2f50', MID - 13, FOOT - 8, 26, 1); px(c, '#8c2f50', MID - 13, FOOT, 26, 1);
  }
  if (grade < 3) return;
  for (const side of [-1, 1]) {
    const from = grade >= 7 ? 62 : 24;
    for (let i = 0; i <= 80 - from; i++) { const y = FOOT - 13 + Math.round(Math.sin((i / (80 - from)) * Math.PI) * 5); px(c, '#7a1f45', MID + side * (from + i), y, 1, 3); px(c, '#d6566d', MID + side * (from + i), y); }
    for (const at of [from, 80]) { px(c, LINE, MID + side * at - 2, FOOT - 17, 5, 21); px(c, GOLD, MID + side * at - 1, FOOT - 16, 3, 19); px(c, SHINE, MID + side * at - 1, FOOT - 16, 1, 19); blob(c, MID + side * at, FOOT - 18, 3, 3, LINE); blob(c, MID + side * at, FOOT - 18, 2, 2, SHINE); }
    if (grade >= 6) c.drawImage(LOTUS_JAR, MID + side * 68 - 14, FOOT - 41);
  }
});

const cache = new Map<string, HTMLCanvasElement>();
const layer = (which: 'back' | 'front', grade: number) => {
  const key = which + grade;
  if (!cache.has(key)) cache.set(key, which === 'back' ? back(grade) : front(grade));
  return cache.get(key)!;
};

const CLOTH = sprite(84, 82, (c) => {
  for (let y = 0; y < 78; y++) {
    const half = Math.round(29 + (y / 78) ** 2 * 10);
    px(c, LINE, 42 - half - 1, y + 1, half * 2 + 2); px(c, '#c9b3e6', 42 - half, y + 1, half * 2);
    for (const k of [-0.72, -0.3, 0.2, 0.62]) { px(c, '#a98fcb', 42 + half * k, y + 1, 3); px(c, '#e2d3f5', 42 + half * k - 4, y + 1, 2); }
  }
  px(c, LINE, 13, 0, 58, 2); px(c, '#e2d3f5', 14, 2, 56, 2);
  for (let x = 4; x < 80; x += 6) { px(c, LINE, x - 1, 77, 7, 4); px(c, GOLD, x, 77, 5, 3); }
  c.drawImage(LOTUS, 34, 32);
});

function rays(c: Ctx, x: number, y: number, t: number) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y);
  const light = c.createRadialGradient(0, 0, 40, 0, 0, 128); light.addColorStop(0, 'rgb(255 200 90 / .3)'); light.addColorStop(1, 'rgb(255 200 90 / 0)'); c.fillStyle = light; c.rotate(CALM.matches ? 0.2 : t * 0.12);
  for (let i = 0; i < 9; i++) { c.rotate((Math.PI * 2) / 9); c.beginPath(); c.moveTo(0, 0); c.lineTo(-17, -128); c.lineTo(17, -128); c.fill(); }
  c.restore();
}
const twinkle = (c: Ctx, x: number, y: number, s: number, color = '#fff6c9') => { if (s > 0) { px(c, color, x - s, y, s * 2 + 1, 1); px(c, color, x, y - s, 1, s * 2 + 1); } };

function jets(c: Ctx, x: number, foot: number, t: number) {
  const time = CALM.matches ? 0.4 : t;
  for (const side of [-1, 1]) for (let k = 0; k < 8; k++) {
    const p = (time * 0.9 + k / 8) % 1;
    px(c, k % 3 ? '#b6e3e2' : '#ffffff', x + side * (18 + 26 * p), foot - 20 - 60 * p * (1 - p), 2, 2 + Math.round(p * 3));
  }
}

function borderOf(grade: number) { return grade < 2 ? 0 : grade < 5 ? 4 : 6; }
function picture(c: Ctx, art: HTMLCanvasElement, x: number, foot: number, grade: number) {
  const [wide, high] = size(grade);
  const [, , w, h] = frameAt(art, 0, 0, wide, high);
  const rim = borderOf(grade);
  const [left, top] = [Math.round(x - w / 2), foot - rise(grade) - h - rim];
  if (rim) {
    box(c, left - rim, top - rim, w + rim * 2, h + rim * 2, GOLD); px(c, SHINE, left - rim + 1, top - rim + 1, w + rim * 2 - 2, 1); px(c, DEEP, left - rim + 1, top + h + rim - 2, w + rim * 2 - 2, 1);
    for (let i = 2; i < w + rim; i += 5) { px(c, DEEP, left - rim + 1 + i, top - rim + 2, 2, 1); px(c, SHINE, left - rim + 1 + i, top + h + 1, 2, 1); }
    for (const cx of [left - rim + 1, left + w + rim - 2]) for (const cy of [top - rim + 1, top + h + rim - 2]) { blob(c, cx, cy, 4, 4, LINE); blob(c, cx, cy, 3, 3, SHINE); px(c, '#d6566d', cx, cy); }
  }
  frame(c, art, [left, top, w, h]);
  if (grade >= 4) { blob(c, x, top - rim, 9, 5, LINE); blob(c, x, top - rim, 8, 4, GOLD); px(c, '#d6566d', x - 1, top - rim - 1, 3, 2); }
  return [left - rim, top - rim, w + rim * 2, h + rim * 2] as [number, number, number, number];
}

function display(c: Ctx, art: HTMLCanvasElement, x: number, foot: number, grade: number, t: number) {
  if (grade >= 8) rays(c, x, foot - 90, t);
  c.drawImage(layer('back', grade), x - MID, foot - FOOT);
  if (grade < 7) picture(c, art, x, foot, grade);
  c.drawImage(layer('front', grade), x - MID, foot - FOOT);
  if (grade >= 7) { picture(c, art, x, foot, grade); jets(c, x, foot, t); }
  if (grade >= 8) for (let i = 0; i < 10; i++) { const k = (t * 0.5 + i * 0.37) % 1; twinkle(c, x - 78 + ((i * 61) % 156), foot - 24 - ((i * 47) % 150), CALM.matches ? 1 : Math.round(Math.sin(k * Math.PI) * 3)); }
}

const CANDLES = sprite(30, 62, (c) => {
  px(c, LINE, 13, 18, 5, 40); px(c, GOLD, 14, 18, 3, 39); px(c, SHINE, 14, 18, 1, 39); px(c, LINE, 7, 56, 17, 6); px(c, GOLD, 8, 57, 15, 4);
  for (let i = -11; i <= 11; i++) { const y = 26 - Math.round((i / 11) ** 2 * 7); px(c, LINE, 15 + i, y - 1, 1, 5); px(c, GOLD, 15 + i, y, 1, 3); }
  for (const [x, y] of [[4, 9], [15, 6], [26, 9]]) { px(c, LINE, x - 2, y, 5, 12); px(c, '#fffaf4', x - 1, y + 1, 3, 10); }
});

export function buildGallery({ pieces }: MuseumData, pixels: Map<string, HTMLCanvasElement>, life: Life): World {
  const rows = hallRows(pieces.length);
  const ROWS = FAR + PITCH * (rows.length - 1) + PORCH;
  const mid = (COLS * T) / 2;
  const [wide, edge] = [COLS * T, (ROWS - 1) * T];
  const [base, ctx] = sheet(wide, ROWS * T);
  const world: World = {
    name: 'gallery', cols: COLS, rows: ROWS, solid: new Uint8Array(COLS * ROWS).fill(1), base, under: [], things: [], spots: [], over: [], glow: [], start: [mid, ROWS * T - 34],
    zones: [{ title: 'My gallery', icon: 'frame', x: T, y: TALL * T, w: wide - 2 * T, h: edge - TALL * T }], doors: [downDoor('garden', mid, ROWS)],
  };
  const fill = (value: number, x: number, y: number, w: number, h: number) => {
    for (let cy = Math.floor(y / T); cy < Math.ceil((y + h) / T); cy++) for (let cx = Math.floor(x / T); cx < Math.ceil((x + w) / T); cx++) world.solid[cy * COLS + cx] = value;
  };
  fill(0, T, TALL * T, wide - 2 * T, edge - TALL * T);

  for (let y = TALL * T; y < edge; y += 32) for (let x = T; x < wide - T; x += 32) {
    const dark = ((x - T) / 32 + (y - TALL * T) / 32) % 2;
    px(ctx, dark ? '#f3dce3' : '#fdf4ee', x, y, 32, 32); px(ctx, dark ? '#e6c8d2' : '#f3e3dc', x + 31, y, 1, 32); px(ctx, dark ? '#e6c8d2' : '#f3e3dc', x, y + 31, 32, 1); px(ctx, dark ? '#fae8ed' : '#ffffff', x + 3, y + 3, 7, 1);
  }

  const high = TALL * T;
  px(ctx, '#f7e6cd', 0, 0, wide, high); px(ctx, LINE, 0, 0, wide, 2); px(ctx, GOLD, 0, 2, wide, 7); px(ctx, SHINE, 0, 2, wide, 2); px(ctx, DEEP, 0, 9, wide, 1);
  px(ctx, '#e4c8ab', 0, high - 26, wide, 24); px(ctx, GOLD, 0, high - 27, wide, 2); for (let x = 6; x < wide; x += 24) { px(ctx, '#f3dcc3', x, high - 21, 18, 14); px(ctx, '#d2b394', x, high - 7, 18, 1); } px(ctx, LINE, 0, high - 2, wide, 2);
  for (let x = mid - 384; x <= mid + 384; x += 96) if (Math.abs(x - mid) > 60) {
    for (let y = 0; y < 82; y++) { const half = y < 22 ? Math.round(22 * Math.sqrt(1 - ((22 - y) / 22) ** 2)) : 22; if (!half) continue; px(ctx, LINE, x - half - 3, 18 + y, half * 2 + 6); px(ctx, GOLD, x - half - 2, 18 + y, half * 2 + 4); px(ctx, y < 34 ? '#f9c9b4' : y < 58 ? '#fbdcb4' : '#b2d7a7', x - half, 18 + y, half * 2); }
    px(ctx, GOLD, x - 1, 19, 2, 80); px(ctx, GOLD, x - 22, 52, 44, 2); px(ctx, LINE, x - 27, 100, 54, 4); px(ctx, SHINE, x - 26, 101, 52, 2);
  }
  for (let x = mid - 336; x <= mid + 336; x += 96) if (Math.abs(x - mid) > 60) { column(ctx, x, high - 2, high - 10, false); }
  drawSilk(ctx, mid - 42, 24, 84, 72);
  ctx.drawImage(LOTUS, mid - 25, 40, 51, 36);
  for (const side of [-1, 1]) for (let i = 0; i < 20; i++) { const h = 92 - Math.abs(i - 6) * 0.5; px(ctx, i % 6 < 3 ? '#8c2f50' : '#b5304c', mid + side * (44 + i) - (side < 0 ? 1 : 0), 12, 1, h); px(ctx, GOLD, mid + side * (44 + i) - (side < 0 ? 1 : 0), 66, 1, 3); }
  drawGarland(ctx, mid - 66, 11, 132, 7);
  sign(ctx, 'MY GALLERY', mid, 101, '#ffe28a');
  drawStrip(ctx, 0, 0, ROWS * T); drawStrip(ctx, COLS - 1, 0, ROWS * T);

  const end = rows.at(-1) === 1 ? FAR * T + 6 : TALL * T;
  px(ctx, '#7a1f45', mid - 41, end, 82, edge - end); px(ctx, GOLD, mid - 40, end, 80, edge - end); px(ctx, '#b5304c', mid - 37, end, 74, edge - end);
  for (const x of [mid - 32, mid + 31]) px(ctx, '#dcab42', x, end, 1, edge - end);
  for (let y = end + 14; y < edge - 8; y += 24) { for (let i = -5; i <= 5; i++) { const half = 9 - Math.abs(i) * 1.7; px(ctx, '#dcab42', mid - half, y + i, 2); px(ctx, '#dcab42', mid + half - 1, y + i, 2); } px(ctx, '#f5b9c8', mid - 1, y - 1, 3, 3); for (const x of [mid - 24, mid + 22]) px(ctx, '#d6566d', x, y - 1, 3, 3); }

  let i = 0;
  rows.forEach((n, row) => {
    const foot = (FAR + PITCH * (rows.length - 1 - row)) * T;
    for (const at of ACROSS[n]) stage(pieces[i], i++, mid + at * T, foot);
  });
  for (let row = 0; row < rows.length; row++) {
    const y = (FAR + PITCH * row + 6) * T;
    for (const x of [mid - 62, mid + 62]) {
      world.things.push(stand(x, y, CANDLES, 16), { y: y + 0.5, draw(c, t) { if (inView(x - 16, y - 64, 32, 20)) [[-11, 9], [0, 6], [11, 9]].forEach(([dx, dy], k) => { const tall = !CALM.matches && Math.sin(t * 7 + k * 2 + x) > 0 ? 5 : 4; px(c, '#ffb648', x + dx - 1, y - 62 + dy - tall, 3, tall); px(c, '#fff6c9', x + dx, y - 62 + dy - 3, 1, 3); }); } });
      fill(1, x - 7, y - 10, 14, 8);
      world.glow.push({ x, y: y - 54, r: 74, on: () => true });
    }
    for (const x of [mid - 15 * T, mid + 15 * T]) { world.things.push(stand(x, y, LOTUS_JAR, 22)); fill(1, x - 8, y - 12, 16, 10); }
  }

  function stage(piece: Piece, order: number, x: number, foot: number) {
    const art = pixels.get(piece.id)!;
    let [was, shown, since] = [-1, -1, -99];
    const around = (): [number, number, number, number] => { const [w, h] = size(Math.max(1, life.grade(piece.id))); return [x - w / 2 - 8, foot - rise(life.grade(piece.id)) - h - 16, w + 16, h + rise(life.grade(piece.id)) + 14]; };
    const roof = (grade: number) => (grade < 5 ? around()[1] - 4 : foot - [156, 180, 180, 198][grade - 5]);
    world.things.push({
      y: foot,
      draw(c, t) {
        if (!inView(x - MID - 40, foot - FOOT - 20, W + 80, H + 30)) return;
        const grade = life.grade(piece.id);
        if (grade !== shown) { [was, since] = [shown, shown < 0 ? -99 : t]; shown = grade; }
        shadow(c, x - 80, foot + 1, 160);
        const k = CALM.matches ? 1 : Math.min(1, (t - since) / BUILD);
        const line = foot - Math.round(k * 196);
        if (k < 1 && was > 0) {
          for (const [level, top, tall] of [[was, foot - 260, line - foot + 260], [grade, line, foot + 20 - line]]) { c.save(); c.beginPath(); c.rect(x - 130, top, 260, tall); c.clip(); display(c, art, x, foot, level, t); c.restore(); }
          c.fillStyle = 'rgb(255 225 130 / .3)'; c.fillRect(x - 90, line - 7, 180, 14); px(c, '#fff6c9', x - 88, line - 1, 176, 3);
          for (let n = 0; n < 16; n++) twinkle(c, x - 86 + ((n * 53 + Math.floor(t * 20) * 31) % 172), line - 12 + ((n * 17) % 26), 1 + (n % 3));
        } else {
          display(c, art, x, foot, Math.max(1, grade), t);
          const fall = grade ? k * 1.5 : 0;
          if (fall < 1) {
            c.save(); c.beginPath(); c.rect(x - 60, foot - 110, 120, 109); c.clip(); c.globalAlpha = 1 - fall ** 3; c.drawImage(CLOTH, x - 42, foot - 88 + Math.round(fall ** 2 * 90)); c.restore();
          }
          if (k < 1) for (let n = 0; n < 14; n++) { const a = n * 2.4; const far = 20 + k * 74; twinkle(c, x + Math.cos(a) * far, foot - 56 + Math.sin(a) * far * 0.8, Math.round((1 - k) * 4)); }
          if (!grade) priceTag(c, short(life.printPrice(piece.id)), x, foot - 15, false);
        }
        if (!grade) return;
        const pay = life.printPay(piece.id);
        const every = Math.max(4, 1 / pay);
        const age = ((t + order * 1.7) % every) / 1.3;
        if (age > 1 || CALM.matches) return;
        const text = `+${short(Math.round(pay * every))}`;
        const [cx, cy] = [Math.round(x - textWidth(text) / 2 + 6), roof(grade) - 4 - Math.round(age * 14)];
        c.save(); c.globalAlpha = Math.min(1, (1 - age) * 3);
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pixelText(c, text, cx + textWidth(text) / 2 + dx, cy + dy, LINE);
        pixelText(c, text, cx + textWidth(text) / 2, cy, '#ffe28a');
        blob(c, cx - 6, cy + 3, 4, 4, LINE); blob(c, cx - 6, cy + 3, 3, 3, GOLD); px(c, SHINE, cx - 7, cy + 2, 2, 2);
        c.restore();
      },
    });
    fill(1, x - 80, foot - 2 * T, 160, 2 * T);
    world.glow.push({ x, y: foot - 70, r: 84, on: () => life.grade(piece.id) > 0 });
    world.spots.push({ x, y: foot + 14, reach: 34, piece, pixels: art, print: true, mine: true, label: () => `Look at ${piece.title}${life.grade(piece.id) ? '' : `, ${short(life.printPrice(piece.id))}`}`, get hit() { return around(); }, get marker(): [number, number] { return [x, roof(life.grade(piece.id))]; } });
  }

  const [deskX, deskY] = [mid - 9.5 * T, edge - 40];
  const desk = sprite(74, 46, (c) => {
    box(c, 0, 12, 74, 34, '#8c2f50'); px(c, GOLD, 1, 13, 72, 3); px(c, '#b5304c', 5, 21, 64, 20); for (const x of [16, 37, 58]) { px(c, GOLD, x - 4, 30, 9, 1); px(c, GOLD, x, 26, 1, 9); px(c, SHINE, x - 1, 29, 3, 3); }
    px(c, LINE, 21, 4, 32, 10); px(c, '#fffaf0', 22, 5, 14, 7); px(c, '#fffaf0', 38, 5, 14, 7); for (const y of [7, 9]) { px(c, '#c9b3a0', 24, y, 10); px(c, '#c9b3a0', 40, y, 10); }
    c.drawImage(icon('crown'), 0, 0, 17, 17, 56, 0, 15, 15);
  });
  world.things.push(stand(deskX, deskY, desk), { y: deskY + 0.5, draw(c) { const pay = life.galleryPay * 60; if (pay && inView(deskX - 70, deskY - 80, 140, 30)) sign(c, `${short(Math.round(pay))} a minute`, deskX, deskY - 68, '#ffe28a'); } });
  fill(1, deskX - 36, deskY - 20, 72, 18);
  world.spots.push({ x: deskX, y: deskY + 14, hit: [deskX - 37, deskY - 48, 74, 48], label: 'Open the print book', marker: [deskX, deskY - 52], reach: 34, use: (p) => p.panel('gallery') });
  world.things.push(stand(mid + 9.5 * T, deskY, LOTUS_JAR, 22)); fill(1, mid + 9.5 * T - 8, deskY - 12, 16, 10);

  frontDoor(world, ctx, '#b5304c', '#d6566d');
  fill(0, mid - 16, edge, 32, T);
  return world;
}
