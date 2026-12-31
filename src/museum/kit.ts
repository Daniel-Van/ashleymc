import { kept, pixelText, pixelate, px, random, sheet, textWidth, type Ctx, type Dir } from './art';
import { LINE, blob, blobs, drawCritter, type Kind } from './critters';

import type { Life } from './life';
import type { Place } from './wire';

export const T = 16;
export const CALM = matchMedia('(prefers-reduced-motion: reduce)');
export const outdoors = (place: Place) => place === 'garden' || place === 'farm';

export interface Piece { id: string; title: string; alt: string; series: string; facts: string[]; text: string[]; ratio: number; small: string; full: string; href: string; print?: string }
export interface MuseumData { pieces: Piece[]; rooms: { id: string; title: string; wall: string }[]; name: string; about: string }

export interface Pose { x: number; y: number; z: number; dir: Dir; cut: number; asleep?: boolean; off: [number, number] }
export type Panel = 'cook' | 'shop' | 'wardrobe' | 'gifts' | 'prints' | 'easel' | 'visitors' | 'teleport' | 'farm' | 'order' | 'cafe' | 'fuse' | 'gallery' | 'welcome';
export interface Player {
  pop(item: string, from: [number, number]): void;
  burst(kind: 'dirt' | 'water' | 'leaf' | 'heart' | 'spark' | 'bubble' | 'coin' | 'cloth' | 'dust' | 'poop' | 'muck', x: number, y: number, n?: number): void;
  tell(text: string): void;
  rest(pose: Pose): void;
  sleep(pose: Pose): void;
  hide(pose: Pose): void;
  panel(name: Panel): void;
  visit(place: Place, x: number, y: number): void;
  near(x: number, y: number, far: number): boolean;
}
export type Line = string | [who: string, text: string];
export interface Ask { q: string; a: Line[]; done?(): void }
export interface Talk { who: string; lines: Line[]; asks?: Ask[] }
export interface Spot {
  x: number;
  y: number;
  hit: [number, number, number, number];
  label: string | (() => string);
  marker: [number, number];
  reach?: number;
  piece?: Piece;
  pixels?: HTMLCanvasElement;
  print?: boolean;
  mine?: boolean;
  talk?: Talk | (() => Talk);
  href?: string;
  use?(player: Player): void;
  off?(): boolean;
}
export interface Thing { y: number; draw(ctx: Ctx, time: number): void }
export interface World {
  name: Place;
  cols: number;
  rows: number;
  solid: Uint8Array;
  base: HTMLCanvasElement;
  under: ((ctx: Ctx, time: number) => void)[];
  things: Thing[];
  spots: Spot[];
  over: ((ctx: Ctx, time: number) => void)[];
  glow: { x: number; y: number; r: number; on(): boolean }[];
  start: [number, number];
  zones: { title: string; icon?: string; x: number; y: number; w: number; h: number }[];
  doors: Door[];
  bed?: Pose;
  soil?(cx: number, cy: number): boolean;
}
// You leave through `past` and arrive standing at `land`.
export interface Door { to: Place; x: number; y: number; open: number; past: [number, number]; land: [number, number]; rect: [number, number, number, number]; dir: 'up' | 'down' }
export const upDoor = (to: Place, x: number, y: number): Door => ({ to, x, y, open: 0, past: [x, y - 14], land: [x, y + 27], rect: [x - 12, y - 6, 24, 8], dir: 'up' });
export const downDoor = (to: Place, x: number, rows: number): Door => ({ to, x, y: (rows - 1) * T, open: 0, past: [x, rows * T + 2], land: [x, rows * T - 34], rect: [x - 16, rows * T - 9, 32, 12], dir: 'down' });

export const view = { x: 0, y: 0, w: 0, h: 0 };
export const inView = (x: number, y: number, w: number, h: number) => x < view.x + view.w && x + w > view.x && y < view.y + view.h && y + h > view.y;

export const WALLS: Record<string, { base: string; light: string; dark: string; rug: string; rugLight: string }> = {
  indigo: { base: '#7a80be', light: '#858bc9', dark: '#686faf', rug: '#e58ca2', rugLight: '#f6a7b4' },
  butter: { base: '#ead784', light: '#f1e197', dark: '#cdb766', rug: '#89bc8c', rugLight: '#b2d7a7' },
  pink: { base: '#e4809b', light: '#eb8ea5', dark: '#c66b86', rug: '#848ac5', rugLight: '#abaede' },
  green: { base: '#8dbc8e', light: '#9ac798', dark: '#71a27c', rug: '#e6c66a', rugLight: '#f4df93' },
  stone: { base: '#e3cdb1', light: '#ecd7b6', dark: '#c6b09c', rug: '#e58ca2', rugLight: '#f6a7b4' },
  tile: { base: '#a9d3d3', light: '#b6dcda', dark: '#86b5ba', rug: '#f392a4', rugLight: '#f9b7c1' },
  lilac: { base: '#c9b3e6', light: '#d6c3ee', dark: '#a98fcb', rug: '#f392a4', rugLight: '#f9b7c1' },
  night: { base: '#4a4f8c', light: '#525797', dark: '#3b3f76', rug: '#e58ca2', rugLight: '#f6a7b4' },
  timber: { base: '#e1b482', light: '#eac290', dark: '#c29468', rug: '#e58ca2', rugLight: '#f6a7b4' },
};

export const WALL = 5;

export async function loadPixels(pieces: Piece[], step?: () => void): Promise<Map<string, HTMLCanvasElement>> {
  const out = new Map<string, HTMLCanvasElement>();
  await Promise.all(
    pieces.map(async (p) => {
      const h = Math.round(Math.min(48, 62 / p.ratio));
      const w = Math.round(h * p.ratio);
      const image = new Image();
      image.src = p.small;
      try {
        await Promise.race([image.decode(), new Promise((_, fail) => setTimeout(fail, 5000))]);
        const art = pixelate(image, w, h);
        PHOTOS.set(art, image);
        out.set(p.id, art);
      } catch {
        const [blank, ctx] = sheet(w, h);
        px(ctx, '#afa187', 0, 0, w, h);
        out.set(p.id, blank);
      }
      step?.();
    }),
  );
  return out;
}

export function drawFloor(ctx: Ctx, x0: number, y0: number, w: number, h: number, seed: number) {
  const rand = random(seed);
  const tones = ['#deb284', '#d9ac7e', '#e2b78a', '#d6a87b'];
  for (let y = 0; y < h; y += 8) {
    let x = -Math.floor(rand() * 40);
    while (x < w) {
      const len = 34 + Math.floor(rand() * 30);
      const from = Math.max(0, x);
      const to = Math.min(w, x + len);
      if (to > from) {
        px(ctx, tones[Math.floor(rand() * 4)], x0 + from, y0 + y, to - from, 8);
        px(ctx, '#e9c295', x0 + from, y0 + y, to - from, 1);
        px(ctx, '#c89a74', x0 + from, y0 + y + 7, to - from, 1);
        px(ctx, '#c89a74', x0 + to - 1, y0 + y, 1, 8);
      }
      x += len;
    }
  }
}

export function drawTiles(ctx: Ctx, x0: number, y0: number, w: number, h: number, a: string, b: string, line: string) {
  for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) {
    px(ctx, (x + y) % 32 ? a : b, x0 + x, y0 + y, 16, Math.min(16, h - y));
    px(ctx, line, x0 + x, y0 + y + 15, 16, 1);
    px(ctx, line, x0 + x + 15, y0 + y, 1, 16);
  }
}

export function drawWall(ctx: Ctx, x: number, y: number, w: number, wall: string) {
  const c = WALLS[wall] ?? WALLS.green;
  const h = WALL * T;
  px(ctx, c.base, x, y, w, h);
  for (let v = 8; v < w; v += 16) px(ctx, c.light, x + v, y, 5, h);
  px(ctx, LINE, x, y, w, 2);
  px(ctx, '#f6dea9', x, y + 2, w, 5);
  px(ctx, c.dark, x, y + 7, w, 1);
  for (let v = 0; v < w; v += 8) px(ctx, '#f6dea9', x + v + 1, y + 7, 6, 2);
  px(ctx, '#f6dea9', x, y + h - 12, w, 12);
  px(ctx, c.dark, x, y + h - 13, w, 1);
  px(ctx, '#d6b898', x, y + h - 3, w, 2);
  px(ctx, LINE, x, y + h - 1, w, 1);
}

export function drawDoorway(ctx: Ctx, x: number, y: number) {
  const h = WALL * T;
  drawFloor(ctx, x, y, 32, h, y + 9);
  ctx.fillStyle = 'rgb(90 40 80 / .2)';
  ctx.fillRect(x, y, 32, 40);
  for (const side of [x - 5, x + 32]) {
    px(ctx, LINE, side - 1, y + 30, 7, h - 30);
    px(ctx, '#f6dea9', side, y + 30, 5, h - 31);
    px(ctx, '#d6b898', side + 4, y + 30, 1, h - 31);
  }
}

export function sign(ctx: Ctx, text: string, x: number, y: number, back = '#fff4d8', ink = '#7a1f45') {
  const w = textWidth(text) + 12;
  const left = Math.round(x - w / 2);
  px(ctx, LINE, left, y, w, 16);
  px(ctx, LINE, left - 1, y + 1, w + 2, 14);
  px(ctx, back, left, y + 1, w, 14);
  px(ctx, '#f5a0b0', left, y + 14, w, 1);
  pixelText(ctx, text, x, y + 5, ink);
}

export function priceTag(ctx: Ctx, text: string, x: number, y: number, mine: boolean) {
  const w = mine ? 13 : textWidth(text) + 6;
  px(ctx, LINE, x - w / 2 - 1, y, w + 2, 13); px(ctx, mine ? '#6fae6b' : '#fffaf0', x - w / 2, y + 1, w, 11);
  if (mine) heart(ctx, '#fffaf0', x, y + 5); else pixelText(ctx, text, x, y + 3, '#7a1f45');
}

export function drawStrip(ctx: Ctx, cx: number, from: number, to: number) {
  px(ctx, LINE, cx * T, from, T, to - from);
  px(ctx, '#f6dea9', cx * T + 2, from, T - 4, to - from);
  px(ctx, '#d6b898', cx * T + T - 5, from, 3, to - from);
}
export function drawOpening(ctx: Ctx, cx: number, top: number, bottom: number) {
  drawStrip(ctx, cx, top * T, bottom * T);
  const y = (top + WALL) * T;
  drawFloor(ctx, cx * T, y, T, 3 * T, cx);
  px(ctx, LINE, cx * T, y - 48, T, 48);
  px(ctx, '#e3cdb1', cx * T + 1, y - 47, T - 2, 46);
  px(ctx, '#f6dea9', cx * T + 1, y - 12, T - 2, 11);
  px(ctx, LINE, cx * T, y + 3 * T, T, 2);
}
export function drawLintel(ctx: Ctx, x: number, y: number, wall: string, text: string) {
  const c = WALLS[wall] ?? WALLS.green;
  px(ctx, c.base, x, y + 9, 32, 21);
  px(ctx, LINE, x, y, 32, 2);
  px(ctx, '#f6dea9', x, y + 2, 32, 6);
  px(ctx, LINE, x - 7, y + 24, 46, 8);
  px(ctx, '#f6dea9', x - 6, y + 25, 44, 6);
  px(ctx, '#d6b898', x - 6, y + 30, 44, 1);
  sign(ctx, text, x + 16, y + 9);
}

export function heart(ctx: Ctx, color: string, x: number, y: number) {
  px(ctx, color, x - 3, y - 2, 3, 3);
  px(ctx, color, x + 1, y - 2, 3, 3);
  px(ctx, color, x - 3, y, 7, 1);
  px(ctx, color, x - 2, y + 1, 5, 1);
  px(ctx, color, x - 1, y + 2, 3, 1);
  px(ctx, color, x, y + 3);
}

export function drawRug(ctx: Ctx, cx: number, y: number, h: number, wall: string) {
  const c = WALLS[wall] ?? WALLS.green;
  px(ctx, c.rug, cx - 24, y, 48, h);
  for (let v = 0; v < h; v += 6) for (const x of [cx - 26, cx + 24]) px(ctx, c.rug, x, y + v + 1, 2, 4);
  for (const x of [cx - 21, cx + 19]) px(ctx, c.rugLight, x, y, 2, h);
  for (let v = 10; v < h - 4; v += 16) heart(ctx, c.rugLight, cx, y + v);
}

type Rect = [number, number, number, number];
const PHOTOS = new WeakMap<HTMLCanvasElement, HTMLImageElement>();
export function frameAt(art: HTMLCanvasElement, cx: number, cy: number, wide: number, high: number): Rect {
  const photo = PHOTOS.get(art);
  const ratio = photo ? photo.naturalWidth / photo.naturalHeight : art.width / art.height;
  const h = Math.min(high, wide / ratio);
  const [w, tall] = [Math.round(h * ratio), Math.round(h)];
  return [Math.round(cx - w / 2) - 4, Math.round(cy - tall / 2) - 4, w + 8, tall + 8];
}

export function frame(c: Ctx, art: HTMLCanvasElement, [x, y, w, h]: Rect) {
  c.fillStyle = 'rgb(70 30 70 / .22)'; c.fillRect(x + 2, y + 5, w - 2, h - 2);
  px(c, LINE, x, y + 1, w, h - 2); px(c, LINE, x + 1, y, w - 2, h);
  px(c, '#e6bf67', x + 1, y + 1, w - 2, h - 2); px(c, '#f3dd90', x + 1, y + 1, w - 2, 1); px(c, '#ca9951', x + 1, y + h - 2, w - 2, 1);
  px(c, LINE, x + 3, y + 3, w - 6, h - 6);
  c.drawImage(sized(art, w - 8, h - 8, c.getTransform().a), x + 4, y + 4, w - 8, h - 8);
}

// Shrinking a photo well is slow, so each one is shrunk once to the exact size it hangs at.
const SIZED = new WeakMap<HTMLCanvasElement, ReturnType<typeof kept<HTMLCanvasElement>>>();
function sized(art: HTMLCanvasElement, w: number, h: number, scale: number) {
  const photo = PHOTOS.get(art);
  if (!photo) return art;
  let sizes = SIZED.get(art);
  if (!sizes) SIZED.set(art, (sizes = kept(4)));
  return sizes(`${w} ${h} ${scale}`, () => {
    const [canvas, c] = sheet(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(photo, 0, 0, canvas.width, canvas.height);
    return canvas;
  });
}

const EYE = 38;
export function hang(c: Ctx, art: HTMLCanvasElement, cx: number, wallTop: number, wide = 62, high = 54, lit = true) {
  const rect = frameAt(art, cx, wallTop + EYE, wide, high);
  const [x, y, w, h] = rect;
  if (!inView(x - 20, y - 12, w + 40, h + 70)) return;
  if (lit) {
    c.fillStyle = 'rgb(255 248 215 / .13)';
    for (let i = 3; i > 0; i--) c.fillRect(x - i * 4, y - 2 - i, w + i * 8, h + 4 + i * 3);
    for (let i = 0; i < 5; i++) c.fillRect(cx - w / 2 + 6 - i * 3, wallTop + WALL * T + i * 5, w - 12 + i * 6, 5);
  }
  frame(c, art, rect);
}

export function partition(world: World, left: number, foot: number, w: number, h: number, wall: string) {
  const [image, c] = sheet(w, WALL * T);
  drawWall(c, 0, 0, w, wall);
  px(c, LINE, 0, 0, 1, WALL * T); px(c, LINE, w - 1, 0, 1, WALL * T);
  world.things.push({ y: foot - 1, draw(out) {
    if (!inView(left, foot - h, w, h + 4)) return;
    shadow(out, left, foot, w);
    out.drawImage(image, 0, 0, w, h - 14, left, foot - h, w, h - 14); out.drawImage(image, 0, WALL * T - 14, w, 14, left, foot - 14, w, 14);
  } });
  for (let y = Math.ceil((foot - h) / T); y < Math.floor(foot / T); y++) for (let x = Math.round(left / T); x < Math.round((left + w) / T); x++) world.solid[y * world.cols + x] = 1;
}

interface Show { x: number; top: number; pick(): number; wide?: number; high?: number; y?: number; print?: boolean; easel?: boolean; extra?(c: Ctx, piece: Piece): void; from?: [number, number] }
export function show(world: World, pieces: Piece[], pixels: Map<string, HTMLCanvasElement>, life: Pick<Life, 'shines'>, { x, top, pick, wide = 62, high = 54, y, print, easel, extra, from = [x, (y ?? top + WALL * T) + 13] }: Show) {
  if (!pieces.length) return;
  const n = pieces.length;
  const now = () => pieces[((pick() % n) + n) % n];
  const art = () => pixels.get(now().id)!;
  const hit = () => frameAt(art(), x, top + EYE, wide, high);
  const foot = y ?? top + WALL * T;
  const draw = (c: Ctx, t: number) => {
    if (easel && inView(x - 40, foot - 90, 80, 100)) {
      shadow(c, x - 18, foot, 36);
      for (let i = 0; i < 74; i++) for (const d of [-1, 1]) { px(c, LINE, x - 2 + d * (3 + i * 0.22), foot - 74 + i, 4, 1); px(c, '#c48f63', x - 1 + d * (3 + i * 0.22), foot - 74 + i, 2, 1); }
    }
    const rect = hit();
    hang(c, art(), x, top, wide, high, !easel);
    if (easel) { px(c, LINE, x - 24, rect[1] + rect[3] - 1, 48, 5); px(c, '#dba878', x - 23, rect[1] + rect[3], 46, 3); }
    if (life.shines(now().id)) shine(c, rect, t + x * 0.013);
    extra?.(c, now());
  };
  if (y === undefined) world.under.push(draw); else world.things.push({ y, draw });
  world.spots.push({
    x: from[0], y: from[1], print, label: () => `Look at ${now().title}`,
    get hit() { return hit(); }, get marker(): [number, number] { return [x, hit()[1] - 4]; }, get piece() { return now(); }, get pixels() { return art(); },
  });
}

const halos = kept<HTMLCanvasElement>(60);
const halo = (w: number, h: number, pulse: number) => halos(`${w} ${h} ${pulse}`, () => sprite(w + 12, h + 12, (c) => {
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) { const g = 1 + i * 2 + pulse; c.fillStyle = `rgb(255 186 60 / ${0.13 - i * 0.03})`; c.fillRect(6 - g, 6 - g, w + g * 2, h + g * 2); }
  c.clearRect(10, 10, w - 8, h - 8);
}));
const gleams = kept<HTMLCanvasElement>(60);
const gleam = (h: number) => gleams(String(h), () => sprite(h + 7, h, (c) => { for (let v = 0; v < h; v += 2) px(c, 'rgb(255 250 215 / .2)', h - v, v, 7, 2); }));

export function shine(c: Ctx, [x, y, w, h]: [number, number, number, number], t: number) {
  if (!inView(x - 16, y - 16, w + 32, h + 32)) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  const pulse = 0.5 + Math.sin(t * 2.4) * 0.5;
  c.drawImage(halo(w, h, Math.round(pulse)), x - 6, y - 6);
  const left = Math.round(((t * 0.3 + x / 90) % 1) * (w + h) * 2.6 - 30) - h;
  const from = Math.max(1, left);
  const to = Math.min(w - 1, left + h + 7);
  if (to > from) c.drawImage(gleam(h), from - left, 1, to - from, h - 2, x + from, y + 1, to - from, h - 2);
  c.restore();
  for (let i = 0; i < 7; i++) {
    const k = (t * 0.6 + i * 0.37) % 1;
    const s = Math.round(Math.sin(k * Math.PI) * 3);
    const along = (i * 0.618 + Math.floor(t * 0.6 + i * 0.37) * 0.23) % 1;
    const [sx, sy] = i % 2 ? [x + along * w, i % 4 > 1 ? y - 2 : y + h + 1] : [i % 4 ? x - 2 : x + w + 1, y + along * h];
    px(c, '#fff6c9', sx - s, sy, s * 2 + 1, 1); px(c, '#fff6c9', sx, sy - s, 1, s * 2 + 1);
  }
}

export const shadow = (ctx: Ctx, x: number, y: number, w: number) => {
  ctx.fillStyle = 'rgb(70 30 70 / .18)';
  ctx.fillRect(x, y - 2, w, 4);
};

export const face = (ctx: Ctx, x: number, y: number) => {
  px(ctx, LINE, x - 3, y, 1, 2);
  px(ctx, LINE, x + 3, y, 1, 2);
  px(ctx, LINE, x, y + 2, 1, 1);
  px(ctx, '#f28497', x - 5, y + 2, 2, 1);
  px(ctx, '#f28497', x + 4, y + 2, 2, 1);
};

export const bench = (x: number, y: number, color = '#f392a4'): Thing => ({
  y,
  draw(ctx) {
    shadow(ctx, x, y, 48);
    for (const lx of [x + 4, x + 39]) { px(ctx, LINE, lx, y - 5, 5, 6); px(ctx, '#bd9372', lx + 1, y - 5, 3, 5); }
    px(ctx, LINE, x, y - 13, 48, 9);
    px(ctx, LINE, x + 1, y - 14, 46, 11);
    px(ctx, color, x + 1, y - 13, 46, 9);
    px(ctx, '#dfdcd4', x + 3, y - 12, 42, 1);
    ctx.fillStyle = 'rgb(120 40 90 / .18)';
    ctx.fillRect(x + 1, y - 7, 46, 3);
    for (const bx of [x + 15, x + 31]) px(ctx, LINE, bx, y - 10, 2, 1);
  },
});

export const plant = (x: number, y: number, pot = '#8d9cd6'): Thing => {
  const [canvas, ctx] = sheet(30, 42);
  blobs(ctx, [[8, 17, 5, 5, '#7cb67f'], [21, 17, 5, 5, '#7cb67f'], [15, 10, 7, 7, '#88c389'], [15, 20, 7, 5, '#88c389']]);
  for (const [lx, ly] of [[12, 6], [18, 11], [8, 15], [20, 16], [13, 18]]) px(ctx, '#b1dc9d', lx, ly, 3, 1);
  px(ctx, LINE, 7, 26, 17, 14);
  px(ctx, LINE, 6, 26, 19, 5);
  px(ctx, pot, 8, 27, 15, 12);
  px(ctx, '#dfdcd4', 7, 27, 17, 2);
  face(ctx, 15, 32);
  return {
    y,
    draw(c) {
      shadow(c, x - 9, y, 18);
      c.drawImage(canvas, x - 15, y - 40);
    },
  };
};

export const cat = (x: number, y: number): Thing => ({
  y,
  draw(ctx, t) {
    const breath = Math.sin(t * 2) > 0.3 ? 1 : 0;
    blobs(ctx, [[x, y - 2, 14, 3, '#f392a4'], [x + 3, y - 6, 8, 4 + breath, '#f1be7d'], [x - 5, y - 8, 5, 4, '#f1be7d']]);
    for (const ear of [x - 9, x - 3]) { px(ctx, LINE, ear, y - 15, 3, 3); px(ctx, '#f1be7d', ear + 1, y - 13, 1, 2); }
    for (const eye of [x - 8, x - 4]) px(ctx, LINE, eye, y - 8, 2, 1);
    px(ctx, '#f28497', x - 6, y - 6, 2, 1);
    for (const stripe of [x + 1, x + 5]) px(ctx, '#db9d61', stripe, y - 10 - breath, 2, 3);
    if (t % 4 < 2) heart(ctx, '#f17b97', x - 6 + Math.round(Math.sin(t * 3)), y - 20 - Math.round((t % 4) * 4));
  },
});

export const stool = (x: number, y: number): Thing => ({
  y,
  draw(ctx) {
    shadow(ctx, x - 6, y, 12);
    px(ctx, LINE, x - 4, y - 8, 9, 9);
    px(ctx, '#f6dea9', x - 3, y - 8, 7, 8);
    blobs(ctx, [[x, y - 10, 8, 4, '#f17b86']]);
    for (const [dx, dy] of [[-5, -11], [0, -13], [4, -10]]) px(ctx, '#f6dea9', x + dx, y + dy, 2, 2);
  },
});

export const npc = (kind: Kind, x: number, y: number, dir: 'down' | 'left' | 'right'): Thing => ({
  y,
  draw: (ctx, t) => drawCritter(ctx, kind, x, y, dir, Math.sin(t * 2.2 + x) > 0.75 ? -1 : 0, 0, (t + x) % 3.7 < 0.13),
});

export function drawWindow(ctx: Ctx, x: number, y: number) {
  px(ctx, LINE, x - 1, y - 1, 34, 42);
  px(ctx, '#f6dea9', x, y, 32, 40);
  px(ctx, '#9ed4da', x + 3, y + 3, 26, 34);
  px(ctx, '#dfdcd4', x + 6, y + 9, 10, 3);
  px(ctx, '#dfdcd4', x + 8, y + 7, 5, 2);
  blob(ctx, x + 21, y + 28, 7, 6, '#88c389');
  px(ctx, '#9dca86', x + 3, y + 32, 26, 5);
  px(ctx, '#f6dea9', x + 15, y, 2, 40);
  px(ctx, '#f6dea9', x, y + 19, 32, 2);
  px(ctx, '#d6b898', x - 2, y + 39, 36, 3);
}


export function sprite(w: number, h: number, paint: (ctx: Ctx) => void): HTMLCanvasElement {
  const [canvas, ctx] = sheet(w, h);
  paint(ctx);
  return canvas;
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  px(ctx, LINE, x, y + 1, w, h - 2);
  px(ctx, LINE, x + 1, y, w - 2, h);
  px(ctx, color, x + 1, y + 1, w - 2, h - 2);
}

export const stand = (x: number, y: number, image: HTMLCanvasElement, wide = image.width): Thing => ({
  y,
  draw(ctx) {
    shadow(ctx, x - wide / 2, y, wide);
    ctx.drawImage(image, Math.round(x - image.width / 2), y - image.height);
  },
});

export function frontDoor(world: World, ctx: Ctx, color: string, light: string) {
  const [{ x: mid, y: edge }] = world.doors;
  const wide = world.cols * T;
  px(ctx, LINE, 0, edge, wide, T);
  px(ctx, '#f6dea9', 0, edge + 2, wide, T - 4);
  px(ctx, '#d6b898', 0, edge + 10, wide, 3);
  px(ctx, '#eeca95', mid - 16, edge, 32, T);
  box(ctx, mid - 22, edge - 17, 44, 14, color); heart(ctx, '#fbeecb', mid, edge - 11);
  world.things.push({
    y: 0,
    draw(c) {
      const leaf = Math.round(32 - world.doors[0].open * 26);
      px(c, LINE, mid - 16, edge, leaf, 14);
      px(c, color, mid - 15, edge + 1, leaf - 2, 12); px(c, light, mid - 15, edge + 1, leaf - 2, 2);
      if (leaf > 12) px(c, '#efd069', mid - 16 + leaf - 5, edge + 6, 2, 3);
      for (const x of [mid - 20, mid + 16]) { px(c, LINE, x, edge - 6, 4, T + 6); px(c, '#f6dea9', x + 1, edge - 5, 2, T + 5); }
    },
  });
}
