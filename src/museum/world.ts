import { gardenTree, pixelText, pixelate, px, random, sheet, type Ctx } from './art';
import { LINE, blob, blobs, drawCritter, type Kind } from './critters';

export const T = 16;

export interface Piece { id: string; title: string; alt: string; series: string; facts: string[]; text: string[]; ratio: number; small: string; full: string; href: string }
export interface MuseumData { pieces: Piece[]; rooms: { id: string; title: string; wall: string }[]; name: string; about: string }

export interface Spot {
  x: number;
  y: number;
  hit: [number, number, number, number];
  label: string;
  marker: [number, number];
  piece?: Piece;
  pixels?: HTMLCanvasElement;
  talk?: { who: string; lines: string[] };
  href?: string;
}
export interface Thing { y: number; draw(ctx: Ctx, time: number): void }
export interface World {
  name: 'garden' | 'inside';
  cols: number;
  rows: number;
  solid: Uint8Array;
  base: HTMLCanvasElement;
  things: Thing[];
  spots: Spot[];
  over: ((ctx: Ctx, time: number) => void)[];
  start: [number, number];
  exits: { x: number; y: number; w: number; h: number }[];
  zones: { title: string; x: number; y: number; w: number; h: number }[];
  door: { x: number; y: number; open: number };
  tint?: string;
}

const WALLS: Record<string, { base: string; light: string; dark: string; rug: string; rugLight: string }> = {
  indigo: { base: '#7a80be', light: '#858bc9', dark: '#686faf', rug: '#e58ca2', rugLight: '#f6a7b4' },
  butter: { base: '#ead784', light: '#f1e197', dark: '#cdb766', rug: '#89bc8c', rugLight: '#b2d7a7' },
  pink: { base: '#e4809b', light: '#eb8ea5', dark: '#c66b86', rug: '#848ac5', rugLight: '#abaede' },
  green: { base: '#8dbc8e', light: '#9ac798', dark: '#71a27c', rug: '#e6c66a', rugLight: '#f4df93' },
  stone: { base: '#e3cdb1', light: '#ecd7b6', dark: '#c6b09c', rug: '#e58ca2', rugLight: '#f6a7b4' },
  timber: { base: '#e1b482', light: '#eac290', dark: '#c29468', rug: '#e58ca2', rugLight: '#f6a7b4' },
};

const WALL = 5;
const ROOM = 11;
const HALL = 12;
const WING = 22;
const COURT = 18;
const LEFT = 1;
const MIDDLE = LEFT + WING + 1;
const RIGHT = MIDDLE + COURT + 1;
const COLS = RIGHT + WING + 1;
const HANG = [38, 112, 240, 314];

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

function drawFloor(ctx: Ctx, x0: number, y0: number, w: number, h: number, seed: number) {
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

function drawStone(ctx: Ctx, x0: number, y0: number, w: number, h: number) {
  for (let y = 0; y < h; y += 16) {
    for (let x = 0; x < w; x += 16) {
      const odd = (x + y) % 32 === 0;
      px(ctx, odd ? '#d8c5c5' : '#ccbdc5', x0 + x, y0 + y, 16, 16);
      px(ctx, odd ? '#e3ccc9' : '#d4c4cd', x0 + x, y0 + y, 16, 1);
      px(ctx, '#c1b1ba', x0 + x, y0 + y + 15, 16, 1);
    }
  }
}

function drawWall(ctx: Ctx, x: number, y: number, w: number, wall: string) {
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

function drawDoorway(ctx: Ctx, x: number, y: number, stone = false) {
  const h = WALL * T;
  if (stone) drawStone(ctx, x, y, 32, h);
  else drawFloor(ctx, x, y, 32, h, y + 9);
  ctx.fillStyle = 'rgb(90 40 80 / .2)';
  ctx.fillRect(x, y, 32, 40);
  for (const side of [x - 5, x + 32]) {
    px(ctx, LINE, side - 1, y + 30, 7, h - 30);
    px(ctx, '#f6dea9', side, y + 30, 5, h - 31);
    px(ctx, '#d6b898', side + 4, y + 30, 1, h - 31);
  }
}

function sign(ctx: Ctx, text: string, x: number, y: number) {
  const w = text.length * 4 + 9;
  px(ctx, LINE, x - w / 2, y, w, 13);
  px(ctx, LINE, x - w / 2 - 1, y + 1, w + 2, 11);
  px(ctx, '#f7e0b2', x - w / 2, y + 1, w, 11);
  px(ctx, '#f5a0b0', x - w / 2, y + 10, w, 2);
  pixelText(ctx, text, x, y + 3, '#a44669');
}

function drawLintel(ctx: Ctx, x: number, y: number, wall: string, text: string) {
  const c = WALLS[wall] ?? WALLS.green;
  px(ctx, c.base, x, y + 9, 32, 21);
  px(ctx, LINE, x, y, 32, 2);
  px(ctx, '#f6dea9', x, y + 2, 32, 6);
  px(ctx, LINE, x - 7, y + 24, 46, 8);
  px(ctx, '#f6dea9', x - 6, y + 25, 44, 6);
  px(ctx, '#d6b898', x - 6, y + 30, 44, 1);
  sign(ctx, text, x + 16, y + 10);
}

function heart(ctx: Ctx, color: string, x: number, y: number) {
  px(ctx, color, x - 3, y - 2, 3, 3);
  px(ctx, color, x + 1, y - 2, 3, 3);
  px(ctx, color, x - 3, y, 7, 1);
  px(ctx, color, x - 2, y + 1, 5, 1);
  px(ctx, color, x - 1, y + 2, 3, 1);
  px(ctx, color, x, y + 3);
}

function drawRug(ctx: Ctx, cx: number, y: number, h: number, wall: string) {
  const c = WALLS[wall] ?? WALLS.green;
  px(ctx, c.rug, cx - 24, y, 48, h);
  for (let v = 0; v < h; v += 6) for (const x of [cx - 26, cx + 24]) px(ctx, c.rug, x, y + v + 1, 2, 4);
  for (const x of [cx - 21, cx + 19]) px(ctx, c.rugLight, x, y, 2, h);
  for (let v = 10; v < h - 4; v += 16) heart(ctx, c.rugLight, cx, y + v);
}

function hang(ctx: Ctx, art: HTMLCanvasElement, cx: number, wallTop: number) {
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
  px(ctx, '#dfdcd4', cx - 5, wallTop + WALL * T - 10, 10, 6);
  px(ctx, '#bc9b9f', cx - 3, wallTop + WALL * T - 8, 6, 1);
  px(ctx, '#bc9b9f', cx - 3, wallTop + WALL * T - 6, 4, 1);
  ctx.fillStyle = 'rgb(255 250 210 / .16)';
  for (let i = 0; i < 5; i++) ctx.fillRect(cx - 26 - i * 3, wallTop + WALL * T + i * 5, 52 + i * 6, 5);
  return [x - 4, y - 4, art.width + 8, art.height + 8] as [number, number, number, number];
}

const shadow = (ctx: Ctx, x: number, y: number, w: number) => {
  ctx.fillStyle = 'rgb(70 30 70 / .18)';
  ctx.fillRect(x, y - 2, w, 4);
};

const face = (ctx: Ctx, x: number, y: number) => {
  px(ctx, LINE, x - 3, y, 1, 2);
  px(ctx, LINE, x + 3, y, 1, 2);
  px(ctx, LINE, x, y + 2, 1, 1);
  px(ctx, '#f28497', x - 5, y + 2, 2, 1);
  px(ctx, '#f28497', x + 4, y + 2, 2, 1);
};

const bench = (x: number, y: number, color = '#f392a4'): Thing => ({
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

const plant = (x: number, y: number, pot = '#8d9cd6'): Thing => {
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

const cat = (x: number, y: number): Thing => ({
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

const teaTable = (x: number, y: number): Thing => ({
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

const stool = (x: number, y: number): Thing => ({
  y,
  draw(ctx) {
    shadow(ctx, x - 6, y, 12);
    px(ctx, LINE, x - 4, y - 8, 9, 9);
    px(ctx, '#f6dea9', x - 3, y - 8, 7, 8);
    blobs(ctx, [[x, y - 10, 8, 4, '#f17b86']]);
    for (const [dx, dy] of [[-5, -11], [0, -13], [4, -10]]) px(ctx, '#f6dea9', x + dx, y + dy, 2, 2);
  },
});

const npc = (kind: Kind, x: number, y: number, dir: 'down' | 'left' | 'right'): Thing => ({
  y,
  draw: (ctx, t) => drawCritter(ctx, kind, x, y, dir, Math.sin(t * 2.2 + x) > 0.75 ? -1 : 0, 0, (t + x) % 3.7 < 0.13),
});

function spiralStair(x: number, y: number): Thing {
  const [canvas, ctx] = sheet(84, 136);
  const steps: { x: number; y: number; depth: number; rise: number }[] = [];
  for (let i = 0; i < 520; i++) {
    const turn = (i / 520) * Math.PI * 5 + 0.6;
    const rise = (i / 520) * 92;
    const wide = 30 - Math.sin((i / 520) * Math.PI) * 5;
    steps.push({ x: 42 + Math.cos(turn) * wide, y: 118 - rise + Math.sin(turn) * 10, depth: Math.sin(turn), rise });
  }
  steps.sort((a, b) => Math.sign(a.depth) - Math.sign(b.depth) || a.rise - b.rise);
  for (const front of [false, true]) {
    const half = steps.filter((s) => s.depth > 0 === front);
    for (const s of half) px(ctx, LINE, s.x - 2, s.y - 13, 5, 16);
    for (const s of half) px(ctx, front ? '#e3af79' : '#c69469', s.x - 1, s.y - 12, 3, 14);
    for (const s of half) { px(ctx, front ? '#f3c98e' : '#d7a677', s.x - 1, s.y - 12, 3, 2); px(ctx, '#bd8a61', s.x - 1, s.y + 1, 3, 1); }
  }
  return {
    y,
    draw(c) {
      c.fillStyle = 'rgb(70 30 70 / .16)';
      c.fillRect(x - 32, y - 14, 64, 14);
      c.fillRect(x - 24, y - 17, 48, 20);
      c.drawImage(canvas, x - 42, y - 128);
    },
  };
}

function drawWindow(ctx: Ctx, x: number, y: number) {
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

interface Room { title: string; wall: string; pieces: Piece[]; cafe?: boolean }

export function buildInside(data: MuseumData, pixels: Map<string, HTMLCanvasElement>): World {
  const wings: Room[] = [];
  for (const room of data.rooms) {
    const pieces = data.pieces.filter((p) => p.series === room.id);
    for (let i = 0; i < pieces.length; i += HANG.length) wings.push({ title: room.title, wall: room.wall, pieces: pieces.slice(i, i + HANG.length) });
  }
  if (wings.length % 2 || !wings.length) wings.push({ title: 'Café', wall: 'green', pieces: [], cafe: true });
  const floors = Math.ceil(wings.length / 2);
  const hall = ROOM + floors * ROOM;
  const rows = hall + HALL + 1;
  const mid = (COLS * T) / 2;
  const front = (rows - 1) * T;
  const [base, ctx] = sheet(COLS * T, rows * T);
  const world: World = {
    name: 'inside', cols: COLS, rows, solid: new Uint8Array(COLS * rows).fill(1), base, things: [], spots: [], over: [], zones: [],
    start: [mid, rows * T - 34],
    exits: [{ x: mid - 16, y: rows * T - 9, w: 32, h: 12 }],
    door: { x: mid, y: front, open: 0 },
  };
  const set = (value: number) => (cx: number, cy: number, w = 1, h = 1) => {
    for (let y = cy; y < cy + h; y++) for (let x = cx; x < cx + w; x++) world.solid[y * COLS + x] = value;
  };
  const block = set(1);
  const clear = set(0);
  const zone = (title: string, cx: number, cy: number, w: number, h: number) => world.zones.push({ title, x: cx * T, y: cy * T, w: w * T, h: h * T });
  const doorway = (cx: number, top: number, wall: string, text: string, stone = false) => {
    drawDoorway(ctx, cx * T, top * T, stone);
    clear(cx, top, 2, WALL);
    world.over.push((c) => drawLintel(c, cx * T, top * T, wall, text));
  };

  px(ctx, '#9dca86', 0, 0, COLS * T, ROOM * T);
  const rand = random(12);
  for (let i = 0; i < 700; i++) px(ctx, rand() > 0.5 ? '#add692' : '#8ebd7c', rand() * COLS * T, rand() * ROOM * T, 1, 3);
  for (const [tx, seed] of [[4, 3], [10, 8], [17, 5], [48, 9], [55, 2], [61, 6]]) ctx.drawImage(gardenTree(seed), tx * T - 32, 5 * T + (seed % 3) * 14);

  const middle = MIDDLE * T;
  const courtWide = COURT * T;
  drawWall(ctx, middle, 0, courtWide, 'pink');
  drawFloor(ctx, middle, WALL * T, courtWide, (ROOM - WALL) * T, 5);
  clear(MIDDLE, WALL, COURT, ROOM - WALL);
  zone('The old house', MIDDLE, WALL, COURT, ROOM - WALL);
  drawWindow(ctx, middle + 34, 20);
  drawWindow(ctx, middle + courtWide - 66, 20);
  drawRug(ctx, mid, WALL * T + 22, (ROOM - WALL) * T - 22, 'butter');
  px(ctx, LINE, mid - 27, 22, 54, 59);
  px(ctx, '#e49078', mid - 26, 23, 52, 57);
  for (let y = 0; y < 56; y += 7) for (let x = y % 14 ? 0 : 6; x < 50; x += 13) px(ctx, '#f3a489', mid - 25 + x, 24 + y, Math.min(10, 50 - x), 5);
  px(ctx, LINE, mid - 31, 19, 62, 8);
  px(ctx, '#f6dea9', mid - 30, 20, 60, 6);
  blob(ctx, mid, 62, 16, 16, LINE);
  px(ctx, LINE, mid - 16, 62, 33, 18);
  world.things.push({
    y: WALL * T,
    draw(c, t) {
      const lick = Math.round(Math.sin(t * 9) * 1.5);
      blob(c, mid, 71, 9, 7, '#ed9556');
      blob(c, mid + lick, 66, 5, 7, '#ed9556');
      blob(c, mid - lick, 73, 5, 5, '#efd069');
      px(c, '#a17a62', mid - 12, 77, 24, 3);
    },
  });
  world.things.push(
    cat(mid + 72, 8 * T + 8), teaTable(mid - 76, 9 * T), stool(mid - 104, 9 * T + 4), stool(mid - 48, 9 * T + 4),
    plant(middle + 14, 6 * T + 6, '#efc269'), plant(middle + courtWide - 14, 6 * T + 6, '#efc269'),
  );
  block(36, 8, 2); block(27, 8, 3); block(26, 9); block(30, 9); block(MIDDLE, 5); block(MIDDLE + COURT - 1, 5);
  world.spots.push({ x: mid + 72, y: 9 * T + 14, hit: [mid + 56, 7 * T, 34, 28], label: 'Pet the cat', marker: [mid + 66, 7 * T - 2], talk: { who: 'Cat', lines: ['Prrrrrrrr.'] } });

  const courtTop = ROOM * T;
  const courtFloor = (ROOM + WALL) * T;
  const courtTall = hall * T - courtFloor;
  drawWall(ctx, middle, courtTop, courtWide, 'stone');
  drawStone(ctx, middle, courtFloor, courtWide, courtTall);
  clear(MIDDLE, ROOM + WALL, COURT, floors * ROOM - WALL);
  zone('The court', MIDDLE, ROOM + WALL, COURT, floors * ROOM - WALL);
  for (const ax of [44, 92, courtWide - 92, courtWide - 44]) {
    const x = middle + ax;
    blob(ctx, x, courtTop + 36, 16, 16, LINE);
    px(ctx, LINE, x - 16, courtTop + 36, 33, 31);
    blob(ctx, x, courtTop + 36, 15, 15, '#bdb2d3');
    px(ctx, '#bdb2d3', x - 15, courtTop + 36, 31, 31);
    px(ctx, '#c8b9e1', x - 15, courtTop + 36, 4, 31);
  }
  doorway(32, ROOM, 'stone', 'OLD HOUSE');
  ctx.fillStyle = 'rgb(255 255 255 / .34)';
  for (let y = 0; y < courtTall; y++) {
    for (let k = -1; k < 5; k++) {
      const x = k * 74 + 20 + Math.floor(y * 0.35);
      const from = Math.max(0, x);
      const to = Math.min(courtWide, x + 40);
      if (to > from && y % 52 > 3) ctx.fillRect(middle + from, courtFloor + y, to - from, 1);
    }
  }
  const stairY = courtFloor + 70;
  world.things.push(spiralStair(mid + 84, stairY));
  block(36, ROOM + WALL + 3, 5, 1);
  world.things.push(plant(middle + 14, courtFloor + 70, '#f392a4'), npc('bunny', mid - 72, courtFloor + 66, 'right'));
  block(MIDDLE, ROOM + WALL + 3); block(28, ROOM + WALL + 3);
  world.spots.push({ x: mid - 52, y: courtFloor + 74, hit: [mid - 84, courtFloor + 30, 24, 38], label: 'Say hi', marker: [mid - 72, courtFloor + 24], talk: { who: 'Bunny', lines: ['I come here for the light.', 'And the cake.'] } });
  for (let y = courtFloor + 9 * T; y < hall * T - 3 * T; y += 11 * T) {
    world.things.push(bench(mid - 104, y + 12, '#9da5dd'), bench(mid + 56, y + 12, '#9da5dd'), plant(mid - 40, y + 12, '#efc269'), plant(mid + 40, y + 12, '#efc269'));
    const row = y / T;
    block(26, row, 4); block(36, row, 4); block(30, row); block(35, row);
  }

  wings.forEach((room, i) => {
    const cx = i % 2 ? RIGHT : LEFT;
    const level = floors - 1 - Math.floor(i / 2);
    const top = ROOM + level * ROOM;
    const x = cx * T;
    const wallTop = top * T;
    const floorTop = (top + WALL) * T;
    const wide = WING * T;
    const beyond = wings[i + 2];
    const center = x + wide / 2;
    drawWall(ctx, x, wallTop, wide, room.wall);
    drawFloor(ctx, x, floorTop, wide, (ROOM - WALL) * T, i * 31 + 5);
    clear(cx, top + WALL, WING, ROOM - WALL);
    zone(room.title, cx, top + WALL, WING, ROOM - WALL);
    drawRug(ctx, center, floorTop + (beyond ? 0 : 26), (ROOM - WALL) * T - (beyond ? 0 : 26), room.wall);
    if (beyond) doorway(cx + 10, top, room.wall, beyond.title);

    const seats = room.pieces.length === 1 ? [HANG[1]] : room.pieces.length === 2 ? [HANG[1], HANG[2]] : HANG;
    room.pieces.forEach((piece, k) => {
      const art = pixels.get(piece.id)!;
      const at = x + seats[k];
      const hit = hang(ctx, art, at, wallTop);
      world.spots.push({ x: at, y: floorTop + 13, hit, label: `Look at ${piece.title}`, marker: [at, hit[1] - 4], piece, pixels: art });
    });

    if (room.cafe) {
      const counter = floorTop + 34;
      px(ctx, LINE, x + 44, wallTop + 18, 66, 38);
      px(ctx, '#6e8b79', x + 46, wallTop + 20, 62, 34);
      pixelText(ctx, 'TODAY', x + 77, wallTop + 25, '#f6dea9');
      pixelText(ctx, 'CAKE', x + 77, wallTop + 34, '#f5a0b0');
      pixelText(ctx, 'TEA', x + 77, wallTop + 43, '#f4df93');
      drawWindow(ctx, x + 232, wallTop + 20);
      drawWindow(ctx, x + 290, wallTop + 20);
      world.things.push(npc('bunny', x + 78, counter - 12, 'down'), {
        y: counter,
        draw(c) {
          shadow(c, x + 32, counter, 96);
          px(c, LINE, x + 31, counter - 21, 98, 22);
          px(c, '#f5a0b0', x + 32, counter - 14, 96, 14);
          for (let v = 0; v < 96; v += 16) px(c, '#f6dea9', x + 32 + v, counter - 14, 8, 14);
          px(c, '#f6dea9', x + 30, counter - 21, 100, 6);
          px(c, '#d6b898', x + 30, counter - 15, 100, 1);
          blobs(c, [[x + 48, counter - 25, 7, 4, '#f392a4'], [x + 110, counter - 24, 5, 3, '#b68868'], [x + 97, counter - 24, 4, 3, '#92a0db']]);
          px(c, '#dfdcd4', x + 42, counter - 29, 13, 3);
          px(c, '#ef717b', x + 47, counter - 33, 3, 4);
        },
      });
      block(cx + 1, top + WALL, 8, 2);
      world.spots.push({ x: x + 78, y: counter + 12, hit: [x + 30, counter - 48, 100, 50], label: 'Order something', marker: [x + 78, counter - 54], talk: { who: 'Barista', lines: ['One slice of lily pad cake, coming up.'] } });
      for (const tx of [250, 315]) {
        world.things.push(teaTable(x + tx, floorTop + 54), stool(x + tx - 25, floorTop + 58), stool(x + tx + 25, floorTop + 58));
        block(cx + Math.floor((tx - 32) / T), top + WALL + 3, 5);
      }
      return;
    }
    world.things.push(bench(x + 3 * T, (top + 9) * T, WALLS[room.wall]?.rug), bench(x + 16 * T, (top + 9) * T, WALLS[room.wall]?.rug));
    block(cx + 3, top + 8, 3); block(cx + 16, top + 8, 3);
    const outer = i % 2 ? cx + WING - 1 : cx;
    world.things.push(plant(outer * T + 8, (top + 10) * T + 12));
    block(outer, top + 10);
  });

  const hallTop = hall * T;
  const hallFloor = (hall + WALL) * T;
  const hallTall = front - hallFloor;
  const hallWide = (COLS - 2) * T;
  drawWall(ctx, T, hallTop, hallWide, 'timber');
  drawFloor(ctx, T, hallFloor, hallWide, hallTall, 44);
  clear(1, hall + WALL, COLS - 2, HALL - WALL);
  zone('The long gallery', 1, hall + WALL, COLS - 2, HALL - WALL);
  for (let x = T + 12; x < COLS * T - T; x += 24) {
    for (let v = 9; v < WALL * T - 12; v++) {
      const bend = Math.round(Math.sin((v / (WALL * T)) * Math.PI) * 6);
      px(ctx, '#ac7d5a', x + bend, hallTop + v, 5);
      px(ctx, '#ce9b6a', x + bend + 1, hallTop + v, 2);
    }
    ctx.fillStyle = 'rgb(255 252 225 / .3)';
    for (let v = 0; v < hallTall; v++) ctx.fillRect(x + 6 - Math.round(Math.sin((v / hallTall) * Math.PI) * 7), hallFloor + v, 13, 1);
  }
  for (let y = hallFloor; y < front; y++) {
    const sway = Math.round(Math.sin(((y - hallFloor) / hallTall) * Math.PI * 2) * 9);
    px(ctx, '#d68298', mid - 25 + sway, y, 50);
    px(ctx, '#f5a0b0', mid - 23 + sway, y, 46);
  }
  doorway(32, hall, 'timber', 'COURT', true);
  if (wings[0]) doorway(LEFT + 10, hall, 'timber', wings[0].title);
  if (wings[1]) doorway(RIGHT + 10, hall, 'timber', wings[1].title);
  for (const bx of [5, 17, 45, 57]) {
    world.things.push(bench(bx * T, (hall + 9) * T, '#9aca99'), plant((bx + 4) * T, (hall + 9) * T));
    block(bx, hall + 8, 5);
  }
  world.things.push(npc('duck', mid - 52, front - 34, 'right'));
  block(29, rows - 4);
  world.spots.push({ x: mid - 32, y: front - 30, hit: [mid - 64, front - 70, 24, 38], label: 'Ask the guide', marker: [mid - 52, front - 74], talk: { who: 'Guide', lines: [`Welcome in! There are ${data.pieces.length} pieces on these walls.`, 'Walk up close to one and it turns back into the real thing.', 'The court is straight ahead. There is a cat in the old house behind it.'] } });

  const strip = (cx: number, from: number, to: number) => {
    px(ctx, LINE, cx * T, from, T, to - from);
    px(ctx, '#f6dea9', cx * T + 2, from, T - 4, to - from);
    px(ctx, '#d6b898', cx * T + T - 5, from, 3, to - from);
  };
  strip(0, ROOM * T, rows * T);
  strip(COLS - 1, ROOM * T, rows * T);
  for (const cx of [MIDDLE - 1, RIGHT - 1]) {
    strip(cx, 0, hallTop + 9);
    for (let level = 0; level < floors; level++) {
      const room = wings[(floors - 1 - level) * 2 + (cx === RIGHT - 1 ? 1 : 0)];
      if (!room) continue;
      const top = ROOM + level * ROOM;
      const floorTop = (top + WALL) * T;
      drawStone(ctx, cx * T, floorTop, T, 3 * T);
      px(ctx, LINE, cx * T, floorTop - 48, T, 48);
      px(ctx, '#e3cdb1', cx * T + 1, floorTop - 47, T - 2, 46);
      px(ctx, '#f6dea9', cx * T + 1, floorTop - 12, T - 2, 11);
      px(ctx, LINE, cx * T, floorTop + 3 * T, T, 2);
      clear(cx, top + WALL, 1, 3);
      world.over.push((c) => sign(c, room.title, cx * T + 8, floorTop - 14));
    }
  }

  px(ctx, LINE, 0, front, COLS * T, T);
  px(ctx, '#a5d7da', 0, front + 4, COLS * T, T - 6);
  px(ctx, '#b9e7e6', 0, front + 4, COLS * T, 3);
  px(ctx, '#ce9b6a', 0, front + 1, COLS * T, 3);
  for (let x = 0; x < COLS * T; x += 24) px(ctx, '#ce9b6a', x, front, 4, T);
  px(ctx, '#eeca95', mid - 16, front, 32, T);
  clear(32, rows - 1, 2);
  world.things.push({
    y: 0,
    draw(c) {
      const slide = Math.round(world.door.open * 15);
      for (const [x, w] of [[mid - 16, 16 - slide], [mid + slide, 16 - slide]]) {
        px(c, LINE, x, front, w, 14);
        if (w > 2) { px(c, '#f2849e', x + 1, front + 1, w - 2, 12); px(c, '#f6a7b4', x + 1, front + 1, w - 2, 2); }
      }
      for (const x of [mid - 20, mid + 16]) { px(c, LINE, x, front - 6, 4, T + 6); px(c, '#f6dea9', x + 1, front - 5, 2, T + 5); }
    },
  });
  return world;
}

export function buildGarden(data: MuseumData): World {
  const cols = 32;
  const rows = 24;
  const mid = (cols * T) / 2;
  const [base, ctx] = sheet(cols * T, rows * T);
  const rand = random(8);
  const world: World = {
    name: 'garden', cols, rows, solid: new Uint8Array(cols * rows), base, things: [], spots: [], over: [], zones: [],
    start: [mid, 14.4 * T],
    door: { x: mid, y: 11 * T, open: 0 },
    exits: [{ x: mid - 12, y: 11 * T - 6, w: 24, h: 8 }],
  };
  const block = (cx: number, cy: number, w = 1, h = 1) => {
    for (let y = cy; y < cy + h; y++) for (let x = cx; x < cx + w; x++) world.solid[y * cols + x] = 1;
  };

  px(ctx, '#9dca86', 0, 0, cols * T, rows * T);
  for (let i = 0; i < 1500; i++) {
    const x = rand() * cols * T;
    const y = rand() * rows * T;
    const c = rand() > 0.5 ? '#add692' : '#8ebd7c';
    px(ctx, c, x, y, 1, 3);
    px(ctx, c, x + 2, y + 1, 1, 2);
  }
  for (let y = 10.5 * T; y < rows * T; y++) {
    const edge = 23 + Math.round(Math.sin(y / 7) * 1.5 + Math.sin(y / 3) * 0.8);
    px(ctx, '#cb9d7b', mid - edge - 1, y, edge * 2 + 2);
    px(ctx, '#eeca95', mid - edge, y, edge * 2);
  }
  for (let i = 0; i < 90; i++) {
    const x = mid - 20 + rand() * 38;
    const y = 11 * T + rand() * 13 * T;
    px(ctx, rand() > 0.5 ? '#e0b684' : '#f6d8a3', x, y, 3, 2);
  }
  for (let i = 0; i < 70; i++) {
    const x = rand() * cols * T;
    const y = 11 * T + rand() * 12 * T;
    if (Math.abs(x - mid) < 34) continue;
    const c = ['#f2849e', '#f8eab5', '#efd069', '#9399d8'][Math.floor(rand() * 4)];
    px(ctx, '#7fb279', x + 1, y + 2, 1, 3);
    px(ctx, c, x, y, 3, 1); px(ctx, c, x + 1, y - 1, 1, 3); px(ctx, '#b78826', x + 1, y);
  }

  const pond = [25 * T, 17.5 * T];
  for (let y = -30; y <= 30; y++) {
    const half = Math.round(Math.sqrt(1 - (y / 31) ** 2) * 52 + Math.sin(y / 4) * 2);
    px(ctx, '#e8cd92', pond[0] - half - 3, pond[1] + y, half * 2 + 6);
  }
  for (let y = -27; y <= 27; y++) {
    const half = Math.round(Math.sqrt(1 - (y / 28) ** 2) * 49 + Math.sin(y / 4) * 2);
    px(ctx, y < -20 ? '#78b6c5' : '#8acad2', pond[0] - half, pond[1] + y, half * 2);
  }
  for (const [x, y] of [[-24, 6], [14, 13], [26, -8]]) {
    px(ctx, '#669e70', pond[0] + x, pond[1] + y, 13, 7);
    px(ctx, '#86bc7c', pond[0] + x + 1, pond[1] + y, 11, 5);
    px(ctx, '#e98ea6', pond[0] + x + 4, pond[1] + y - 2, 5, 4);
    px(ctx, '#f8eab5', pond[0] + x + 5, pond[1] + y - 3, 3, 3);
  }
  block(22, 16, 6, 3);
  world.over.push((c, t) => {
    for (let i = 0; i < 6; i++) {
      const x = pond[0] - 36 + ((i * 29) % 68);
      const y = pond[1] - 16 + ((i * 17) % 34);
      if (Math.sin(t * 1.4 + i * 1.7) > 0) px(c, '#b6e3e2', x, y, 7, 1);
    }
  });

  const eaves = 5 * T;
  const foot = 11 * T;
  const wide = cols * T;
  px(ctx, LINE, mid - 112, 1, 224, 70);
  px(ctx, '#83a4d0', mid - 111, 2, 222, 68);
  for (let x = mid - 111; x < mid + 111; x += 26) px(ctx, '#93b2d9', x, 2, 24, 68);
  for (let y = 16; y < 60; y += 16) px(ctx, '#7898c3', mid - 111, y, 222, 1);
  for (const wx of [mid - 80, mid - 28, mid + 14, mid + 62]) {
    px(ctx, LINE, wx - 1, 11, 20, 18);
    px(ctx, '#f4df93', wx, 12, 18, 16);
  }
  px(ctx, LINE, 13, 104, wide - 26, foot - 104);
  px(ctx, '#f6d8a3', 14, 104, wide - 28, foot - 104);
  for (let x = 22; x < wide - 20; x += 20) px(ctx, '#eacb98', x, 104, 1, foot - 104);
  px(ctx, '#d9b69c', 14, foot - 9, wide - 28, 9);
  px(ctx, '#eec6a8', 14, foot - 9, wide - 28, 2);
  for (let x = 6; x < wide - 6; x++) {
    const u = (x - mid) / (mid - 6);
    const top = Math.round(38 + u * u * 26);
    const low = Math.round(112 - u * u * 14);
    const rib = (x + 4) % 14 < 3;
    px(ctx, LINE, x, top - 1, 1, low - top + 2);
    px(ctx, rib ? '#d19e6d' : '#9cd2d8', x, top, 1, low - top);
    if (rib) { if ((x + 4) % 14 === 0) px(ctx, '#e8b981', x, top, 1, low - top); }
    else {
      px(ctx, '#b2e0e1', x, top, 1, Math.round((low - top) * 0.35));
      px(ctx, '#8cc4ce', x, low - Math.round((low - top) * 0.25), 1, Math.round((low - top) * 0.25));
      for (const part of [0.35, 0.7]) px(ctx, '#d19e6d', x, top + Math.round((low - top) * part), 1, 1);
    }
    px(ctx, '#e8b981', x, top, 1, 3);
    px(ctx, '#d19e6d', x, low - 3, 1, 3);
  }

  const panes: [number, number][] = [];
  for (const wx of [40, 116, wide - 146, wide - 70]) {
    const wy = 122;
    px(ctx, LINE, wx - 2, wy - 2, 34, 36);
    px(ctx, '#dfdcd4', wx - 1, wy - 1, 32, 34);
    px(ctx, '#f2d285', wx + 1, wy + 1, 28, 30);
    px(ctx, '#f5e2a1', wx + 1, wy + 1, 28, 9);
    px(ctx, '#dfdcd4', wx + 14, wy, 2, 32);
    px(ctx, LINE, wx - 4, wy + 33, 38, 8);
    px(ctx, '#cb9d7b', wx - 3, wy + 34, 36, 6);
    for (let i = 0; i < 9; i++) { px(ctx, '#7fb279', wx - 2 + i * 4, wy + 30, 3, 4); px(ctx, ['#f2849e', '#f8eab5', '#efd069'][i % 3], wx - 2 + i * 4, wy + 27 + (i % 2), 3, 3); }
    panes.push([wx + 15, wy + 16]);
  }

  px(ctx, LINE, mid - 25, 118, 50, foot - 118);
  px(ctx, '#dfdcd4', mid - 24, 119, 48, foot - 119);
  px(ctx, LINE, mid - 18, 125, 36, foot - 125);
  px(ctx, '#f3dd90', mid - 17, 126, 34, foot - 126);
  px(ctx, '#deb284', mid - 17, foot - 14, 34, 14);
  world.things.push({
    y: 0,
    draw(c) {
      const leaf = Math.round(17 - world.door.open * 13);
      for (const x of [mid - 17, mid + 17 - leaf]) {
        px(c, LINE, x, 126, leaf, foot - 126);
        px(c, '#f2849e', x + 1, 126, leaf - 2, foot - 127);
        if (leaf > 8) {
          px(c, '#f3dd90', x + 3, 131, leaf - 6, 16);
          px(c, '#e07591', x + 3, 153, leaf - 6, 15);
          px(c, '#efd069', x < mid - 1 && x === mid - 17 ? x + leaf - 3 : x + 1, 149, 2, 4);
        }
      }
    },
  });
  px(ctx, LINE, mid - 41, 98, 82, 19);
  px(ctx, LINE, mid - 42, 99, 84, 17);
  px(ctx, '#f7e0b2', mid - 41, 99, 82, 17);
  px(ctx, '#f5a0b0', mid - 41, 113, 82, 3);
  pixelText(ctx, data.name.length * 4 <= 74 ? data.name : 'MUSEUM', mid, 104, '#a44669');
  px(ctx, '#d9b69c', mid - 27, foot - 3, 54, 7);
  px(ctx, '#f7cfac', mid - 27, foot - 3, 54, 3);
  block(0, 0, cols, 11);
  for (const x of [15, 16]) world.solid[10 * cols + x] = 0;

  const trees: [number, number, number][] = [[3, 13, 4], [28, 13.3, 9], [6, 18.6, 15], [2, 21.8, 22], [20.5, 21.8, 41]];
  for (const [tx, ty, seed] of trees) {
    const x = tx * T;
    const y = ty * T;
    for (let i = 0; i < 70; i++) {
      const a = rand() * 7;
      const r = Math.sqrt(rand()) * 34;
      const lx = x + Math.cos(a) * r;
      const ly = y + Math.sin(a) * r * 0.45;
      px(ctx, rand() > 0.5 ? '#86bc7c' : '#7fb279', lx, ly, 3, 1);
      px(ctx, '#7fb279', lx + 1, ly + 1);
    }
    const tree = gardenTree(seed);
    world.things.push({
      y,
      draw(c) {
        c.fillStyle = 'rgb(20 40 20 / .28)';
        c.fillRect(x - 22, y - 5, 44, 8);
        c.fillRect(x - 16, y - 7, 32, 12);
        c.drawImage(tree, x - 32, y - 78);
      },
    });
    block(Math.floor(tx - 0.5), Math.floor(ty - 0.5), 1, 1);
    block(Math.floor(tx), Math.floor(ty - 0.5), 1, 1);
  }

  for (let x = 0; x < cols; x++) {
    if (x > 12 && x < 19) continue;
    const y = 23 * T + 10;
    px(ctx, LINE, x * T, y - 12, 16, 4); px(ctx, '#f8eab5', x * T, y - 11, 16, 2);
    px(ctx, LINE, x * T + 5, y - 17, 6, 18); px(ctx, '#f8eab5', x * T + 6, y - 16, 4, 16); px(ctx, '#c1b698', x * T + 9, y - 16, 1, 16);
  }
  block(0, 23, cols); block(0, 11, 1, 13); block(cols - 1, 11, 1, 13);

  const box = [19.5 * T, 13 * T];
  world.things.push({
    y: box[1],
    draw(c) {
      sign(c, 'Write to me', box[0], box[1] - 43);
      px(c, LINE, box[0] - 2, box[1] - 14, 5, 15); px(c, '#b68868', box[0] - 1, box[1] - 14, 3, 14);
      px(c, LINE, box[0] - 9, box[1] - 25, 19, 13); px(c, '#f2849e', box[0] - 8, box[1] - 24, 17, 11);
      px(c, '#f5a0b0', box[0] - 8, box[1] - 24, 17, 2); px(c, '#f8eab5', box[0] - 5, box[1] - 19, 8, 4);
      px(c, '#7a83c7', box[0] + 9, box[1] - 28, 2, 9); px(c, '#7a83c7', box[0] + 10, box[1] - 28, 5, 4);
    },
  });
  block(19, 12);
  world.spots.push({ x: box[0], y: box[1] + 11, hit: [box[0] - 27, box[1] - 44, 54, 46], label: 'Write to me', marker: [box[0], box[1] - 44], href: `${data.about}#contact` });

  const hour = new Date().getHours();
  const night = hour < 6 || hour >= 19;
  const dusk = hour >= 17 && hour < 19;
  if (night) world.tint = 'rgb(70 80 200 / .15)';
  else if (dusk) world.tint = 'rgb(255 130 110 / .14)';
  world.over.push((c) => {
    if (night || dusk) {
      c.globalCompositeOperation = 'lighter';
      for (const [x, y] of [...panes, [mid, eaves + 52] as [number, number]]) {
        for (const [r, a] of [[14, 0.16], [24, 0.09], [36, 0.05]]) {
          c.fillStyle = `rgb(255 190 90 / ${night ? a : a * 0.6})`;
          blob(c, x, y, r, r, c.fillStyle as string);
        }
      }
      c.globalCompositeOperation = 'source-over';
    }
  });
  return world;
}
