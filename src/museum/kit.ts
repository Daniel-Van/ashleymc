import { pixelText, pixelate, px, random, sheet, type Ctx, type Dir } from './art';
import { LINE, blob, blobs, drawCritter, type Kind } from './critters';

import type { Place } from './wire';

export const T = 16;

export interface Piece { id: string; title: string; alt: string; series: string; facts: string[]; text: string[]; ratio: number; small: string; full: string; href: string }
export interface MuseumData { pieces: Piece[]; rooms: { id: string; title: string; wall: string }[]; name: string; about: string }

export interface Pose { x: number; y: number; z: number; dir: Dir; cut: number; asleep?: boolean; off: [number, number] }
export type Panel = 'cook' | 'shop' | 'wardrobe' | 'gifts' | 'prints' | 'easel' | 'visitors' | 'teleport';
export interface Player {
  pop(item: string, from: [number, number]): void;
  burst(kind: 'dirt' | 'water' | 'leaf' | 'heart' | 'spark' | 'bubble', x: number, y: number, n?: number): void;
  tell(text: string): void;
  rest(pose: Pose): void;
  sleep(pose: Pose): void;
  panel(name: Panel): void;
  visit(place: Place, x: number, y: number): void;
  near(x: number, y: number, far: number): boolean;
}
export interface Spot {
  x: number;
  y: number;
  hit: [number, number, number, number];
  label: string | (() => string);
  marker: [number, number];
  reach?: number;
  piece?: Piece;
  pixels?: HTMLCanvasElement;
  talk?: { who: string; lines: string[] };
  href?: string;
  use?(player: Player): void;
}
export interface Thing { y: number; draw(ctx: Ctx, time: number): void }
export interface World {
  name: 'garden' | 'inside';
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
  exits: { x: number; y: number; w: number; h: number }[];
  zones: { title: string; x: number; y: number; w: number; h: number }[];
  door: { x: number; y: number; open: number };
  soil?: boolean;
}

export const WALLS: Record<string, { base: string; light: string; dark: string; rug: string; rugLight: string }> = {
  indigo: { base: '#7a80be', light: '#858bc9', dark: '#686faf', rug: '#e58ca2', rugLight: '#f6a7b4' },
  butter: { base: '#ead784', light: '#f1e197', dark: '#cdb766', rug: '#89bc8c', rugLight: '#b2d7a7' },
  pink: { base: '#e4809b', light: '#eb8ea5', dark: '#c66b86', rug: '#848ac5', rugLight: '#abaede' },
  green: { base: '#8dbc8e', light: '#9ac798', dark: '#71a27c', rug: '#e6c66a', rugLight: '#f4df93' },
  stone: { base: '#e3cdb1', light: '#ecd7b6', dark: '#c6b09c', rug: '#e58ca2', rugLight: '#f6a7b4' },
  tile: { base: '#a9d3d3', light: '#b6dcda', dark: '#86b5ba', rug: '#f392a4', rugLight: '#f9b7c1' },
  timber: { base: '#e1b482', light: '#eac290', dark: '#c29468', rug: '#e58ca2', rugLight: '#f6a7b4' },
};

export const WALL = 5;

export async function loadPixels(pieces: Piece[]): Promise<Map<string, HTMLCanvasElement>> {
  const out = new Map<string, HTMLCanvasElement>();
  await Promise.all(
    pieces.map(async (p) => {
      const h = Math.round(Math.min(48, 62 / p.ratio));
      const w = Math.round(h * p.ratio);
      const image = new Image();
      image.src = p.small;
      try {
        await Promise.race([image.decode(), new Promise((_, fail) => setTimeout(fail, 5000))]);
        out.set(p.id, pixelate(image, w, h));
      } catch {
        const [blank, ctx] = sheet(w, h);
        px(ctx, '#afa187', 0, 0, w, h);
        out.set(p.id, blank);
      }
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

export function sign(ctx: Ctx, text: string, x: number, y: number) {
  const w = text.length * 4 + 9;
  px(ctx, LINE, x - w / 2, y, w, 13);
  px(ctx, LINE, x - w / 2 - 1, y + 1, w + 2, 11);
  px(ctx, '#f7e0b2', x - w / 2, y + 1, w, 11);
  px(ctx, '#f5a0b0', x - w / 2, y + 10, w, 2);
  pixelText(ctx, text, x, y + 3, '#a44669');
}

export function drawLintel(ctx: Ctx, x: number, y: number, wall: string, text: string) {
  const c = WALLS[wall] ?? WALLS.green;
  px(ctx, c.base, x, y + 9, 32, 21);
  px(ctx, LINE, x, y, 32, 2);
  px(ctx, '#f6dea9', x, y + 2, 32, 6);
  px(ctx, LINE, x - 7, y + 24, 46, 8);
  px(ctx, '#f6dea9', x - 6, y + 25, 44, 6);
  px(ctx, '#d6b898', x - 6, y + 30, 44, 1);
  sign(ctx, text, x + 16, y + 10);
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

export function hang(ctx: Ctx, art: HTMLCanvasElement, cx: number, wallTop: number, lit = true) {
  const x = Math.round(cx - art.width / 2);
  const y = Math.round(wallTop + 38 - art.height / 2);
  ctx.fillStyle = 'rgb(70 30 70 / .22)';
  ctx.fillRect(x - 2, y + 1, art.width + 6, art.height + 6);
  px(ctx, LINE, x - 4, y - 3, art.width + 8, art.height + 6);
  px(ctx, LINE, x - 3, y - 4, art.width + 6, art.height + 8);
  px(ctx, '#e6bf67', x - 3, y - 3, art.width + 6, art.height + 6);
  px(ctx, '#f3dd90', x - 3, y - 3, art.width + 6, 1);
  px(ctx, '#ca9951', x - 3, y + art.height + 2, art.width + 6, 1);
  px(ctx, LINE, x - 1, y - 1, art.width + 2, art.height + 2);
  ctx.drawImage(art, x, y);
  ctx.fillStyle = 'rgb(255 250 210 / .16)';
  if (lit) for (let i = 0; i < 5; i++) ctx.fillRect(cx - 26 - i * 3, wallTop + WALL * T + i * 5, 52 + i * 6, 5);
  return [x - 4, y - 4, art.width + 8, art.height + 8] as [number, number, number, number];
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

export const teaTable = (x: number, y: number): Thing => ({
  y,
  draw(ctx) {
    shadow(ctx, x - 13, y, 26);
    px(ctx, LINE, x - 3, y - 11, 7, 12);
    px(ctx, '#d6b898', x - 2, y - 11, 5, 11);
    blobs(ctx, [[x, y - 13, 15, 5, '#f6dea9']]);
    blob(ctx, x, y - 14, 12, 3, '#dfdcd4');
    blobs(ctx, [[x - 5, y - 18, 3, 2, '#92a0db'], [x + 6, y - 17, 4, 2, '#f392a4']]);
    px(ctx, '#ef717b', x + 5, y - 21, 3, 3);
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
