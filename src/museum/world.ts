import { DOCENT, drawPerson, gardenTree, pixelText, pixelate, px, random, sheet, type Ctx } from './art';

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
  zones: { title: string; y: number }[];
  tint?: string;
}

const WALLS: Record<string, { base: string; light: string; dark: string; rug: string; rugLight: string }> = {
  indigo: { base: '#343a86', light: '#434a9c', dark: '#23275f', rug: '#8e1c48', rugLight: '#d9517d' },
  butter: { base: '#e8d979', light: '#f3e898', dark: '#c0aa49', rug: '#2f6b40', rugLight: '#7fa85c' },
  pink: { base: '#c92a62', light: '#db4a7c', dark: '#8f1743', rug: '#2b3078', rugLight: '#6e76c8' },
  green: { base: '#35683f', light: '#447a4c', dark: '#1f4529', rug: '#c98f14', rugLight: '#f3d255' },
};

const LINE = '#2c1a22';
const COLS = 26;
const ROOM = 11;
const WALL = 5;
const DOOR = [12, 13];
const HANG = [58, 138, 278, 358];

export async function loadPixels(pieces: Piece[]): Promise<Map<string, HTMLCanvasElement>> {
  const out = new Map<string, HTMLCanvasElement>();
  await Promise.all(
    pieces.map(async (p) => {
      const h = Math.round(Math.min(48, 62 / p.ratio));
      const w = Math.round(h * p.ratio);
      const image = new Image();
      image.src = p.small;
      try {
        await image.decode();
        out.set(p.id, pixelate(image, w, h));
      } catch {
        const [blank, ctx] = sheet(w, h);
        px(ctx, '#b9ab93', 0, 0, w, h);
        out.set(p.id, blank);
      }
    }),
  );
  return out;
}

function drawFloor(ctx: Ctx, x0: number, y0: number, w: number, h: number, seed: number) {
  const rand = random(seed);
  const tones = ['#b9794a', '#b17045', '#c08250', '#a96a40'];
  for (let y = 0; y < h; y += 8) {
    let x = -Math.floor(rand() * 40);
    while (x < w) {
      const len = 34 + Math.floor(rand() * 30);
      const from = Math.max(0, x);
      const to = Math.min(w, x + len);
      if (to > from) {
        px(ctx, tones[Math.floor(rand() * 4)], x0 + from, y0 + y, to - from, 8);
        px(ctx, '#cf9561', x0 + from, y0 + y, to - from, 1);
        px(ctx, '#874f31', x0 + from, y0 + y + 7, to - from, 1);
        px(ctx, '#874f31', x0 + to - 1, y0 + y, 1, 8);
        if (rand() > 0.5) px(ctx, '#98603a', x0 + from + 5, y0 + y + 3, Math.min(9, to - from - 6), 1);
      }
      x += len;
    }
  }
}

function drawWall(ctx: Ctx, y: number, wall: string, door: boolean) {
  const c = WALLS[wall] ?? WALLS.green;
  const w = COLS * T;
  const h = WALL * T;
  px(ctx, c.base, 0, y, w, h);
  for (let x = T; x < w; x += 16) {
    px(ctx, c.light, x + 3, y, 1, h);
  }
  px(ctx, LINE, 0, y, w, 2);
  px(ctx, '#e8c98f', 0, y + 2, w, 3);
  px(ctx, '#b98a52', 0, y + 5, w, 2);
  px(ctx, c.dark, 0, y + 7, w, 2);
  px(ctx, '#e8c98f', 0, y + h - 14, w, 2);
  px(ctx, '#8a5636', 0, y + h - 12, w, 12);
  for (let x = T; x < w; x += 20) {
    px(ctx, '#6b3f28', x, y + h - 10, 16, 7);
    px(ctx, '#a56d45', x + 1, y + h - 9, 14, 5);
  }
  px(ctx, '#4a2a1e', 0, y + h - 2, w, 2);
  if (door) {
    const x = DOOR[0] * T;
    drawFloor(ctx, x, y, 32, h, y + 9);
    ctx.fillStyle = 'rgb(30 12 24 / .35)';
    ctx.fillRect(x, y, 32, 40);
    for (const side of [x - 4, x + 32]) {
      px(ctx, LINE, side - 1, y + 30, 6, h - 30);
      px(ctx, '#e8c98f', side, y + 30, 4, h - 30);
      px(ctx, '#b98a52', side + 3, y + 30, 1, h - 30);
    }
  }
}

function drawLintel(ctx: Ctx, y: number, wall: string) {
  const c = WALLS[wall] ?? WALLS.green;
  const x = DOOR[0] * T;
  px(ctx, c.base, x, y + 9, 32, 21);
  px(ctx, LINE, x, y, 32, 2);
  px(ctx, '#e8c98f', x, y + 2, 32, 3);
  px(ctx, '#b98a52', x, y + 5, 32, 2);
  px(ctx, c.dark, x, y + 7, 32, 2);
  px(ctx, LINE, x - 6, y + 25, 44, 7);
  px(ctx, '#f6dfae', x - 5, y + 26, 42, 3);
  px(ctx, '#b98a52', x - 5, y + 29, 42, 2);
}

function drawRug(ctx: Ctx, y: number, h: number, wall: string) {
  const c = WALLS[wall] ?? WALLS.green;
  const x = 11 * T;
  px(ctx, c.rug, x, y, 64, h);
  px(ctx, c.rugLight, x + 3, y, 2, h);
  px(ctx, c.rugLight, x + 59, y, 2, h);
  for (let v = 5; v < h - 6; v += 12) {
    for (let i = 0; i < 5; i++) {
      px(ctx, c.rugLight, x + 32 - i, y + v + i, 1 + i * 2 > 5 ? 1 : 1 + i * 2, 1);
      px(ctx, c.rugLight, x + 32 + i, y + v + i, 1, 1);
    }
  }
}

function hang(ctx: Ctx, art: HTMLCanvasElement, cx: number, wallTop: number) {
  const x = Math.round(cx - art.width / 2);
  const y = Math.round(wallTop + 37 - art.height / 2);
  ctx.fillStyle = 'rgb(20 8 24 / .35)';
  ctx.fillRect(x - 2, y + 1, art.width + 7, art.height + 6);
  px(ctx, LINE, x - 4, y - 4, art.width + 8, art.height + 8);
  px(ctx, '#d9a63a', x - 3, y - 3, art.width + 6, art.height + 6);
  px(ctx, '#f8dc86', x - 3, y - 3, art.width + 6, 1);
  px(ctx, '#f8dc86', x - 3, y - 3, 1, art.height + 6);
  px(ctx, '#8e5f1c', x - 3, y + art.height + 2, art.width + 6, 1);
  px(ctx, '#8e5f1c', x + art.width + 2, y - 3, 1, art.height + 6);
  px(ctx, LINE, x - 1, y - 1, art.width + 2, art.height + 2);
  ctx.drawImage(art, x, y);
  px(ctx, '#f6efdc', cx - 5, wallTop + WALL * T - 11, 10, 6);
  px(ctx, '#8b8172', cx - 3, wallTop + WALL * T - 9, 6, 1);
  px(ctx, '#8b8172', cx - 3, wallTop + WALL * T - 7, 4, 1);
  ctx.fillStyle = 'rgb(255 238 160 / .1)';
  for (let i = 0; i < 5; i++) ctx.fillRect(cx - 26 - i * 3, wallTop + WALL * T + i * 5, 52 + i * 6, 5);
  return [x - 4, y - 4, art.width + 8, art.height + 8] as [number, number, number, number];
}

const bench = (x: number, y: number): Thing => ({
  y,
  draw(ctx) {
    ctx.fillStyle = 'rgb(20 10 30 / .25)';
    ctx.fillRect(x, y - 2, 48, 4);
    px(ctx, LINE, x, y - 13, 48, 9);
    px(ctx, '#e0a566', x + 1, y - 12, 46, 5);
    px(ctx, '#f3c78a', x + 1, y - 12, 46, 1);
    px(ctx, '#8a5636', x + 1, y - 7, 46, 2);
    for (const lx of [x + 3, x + 40]) { px(ctx, LINE, lx, y - 5, 5, 6); px(ctx, '#6b3f28', lx + 1, y - 5, 3, 5); }
  },
});

const plant = (x: number, y: number, seed: number): Thing => {
  const [canvas, ctx] = sheet(24, 38);
  const rand = random(seed);
  px(ctx, LINE, 11, 12, 3, 16);
  px(ctx, '#7b5640', 12, 12, 1, 16);
  for (let i = 0; i < 13; i++) {
    const lx = Math.round(rand() * 15);
    const ly = Math.round(rand() * 15);
    px(ctx, '#1f4a2a', lx, ly, 8, 5);
    px(ctx, i % 3 ? '#4c9a4c' : '#357a3d', lx, ly, 7, 4);
    px(ctx, '#8cc870', lx + 1, ly, 3, 1);
  }
  px(ctx, LINE, 5, 26, 14, 12);
  px(ctx, '#3d6fa8', 6, 27, 12, 10);
  px(ctx, '#6fa2d4', 6, 27, 12, 2);
  px(ctx, '#2b4f80', 15, 29, 3, 8);
  return {
    y,
    draw(c) {
      c.fillStyle = 'rgb(20 10 30 / .25)';
      c.fillRect(x - 8, y - 2, 16, 4);
      c.drawImage(canvas, x - 12, y - 37);
    },
  };
};

const cat = (x: number, y: number): Thing => ({
  y,
  draw(ctx, t) {
    px(ctx, LINE, x - 12, y - 6, 24, 8);
    px(ctx, '#d92262', x - 11, y - 5, 22, 6);
    px(ctx, '#f26a97', x - 11, y - 5, 22, 1);
    const breath = Math.sin(t * 2) > 0.3 ? 1 : 0;
    px(ctx, LINE, x - 9, y - 11 - breath, 18, 9 + breath);
    px(ctx, '#e8a04a', x - 8, y - 10 - breath, 16, 7 + breath);
    for (const s of [-1, 3]) px(ctx, '#b8702a', x + s, y - 10 - breath, 2, 3);
    px(ctx, LINE, x - 10, y - 12, 9, 8);
    px(ctx, '#e8a04a', x - 9, y - 11, 7, 6);
    px(ctx, LINE, x - 10, y - 14, 2, 3);
    px(ctx, LINE, x - 4, y - 14, 2, 3);
    px(ctx, LINE, x - 8, y - 8, 2, 1);
    px(ctx, LINE, x - 5, y - 8, 2, 1);
    px(ctx, '#e8a04a', x + 3 + (Math.sin(t * 1.3) > 0.8 ? 1 : 0), y - 4, 7, 2);
  },
});

const table = (x: number, y: number): Thing => ({
  y,
  draw(ctx) {
    ctx.fillStyle = 'rgb(20 10 30 / .25)';
    ctx.fillRect(x, y - 2, 48, 4);
    px(ctx, LINE, x, y - 22, 48, 13);
    px(ctx, '#d9995c', x + 1, y - 21, 46, 8);
    px(ctx, '#f0bc80', x + 1, y - 21, 46, 1);
    px(ctx, '#8a5636', x + 1, y - 13, 46, 3);
    for (const lx of [x + 2, x + 41]) { px(ctx, LINE, lx, y - 9, 5, 10); px(ctx, '#6b3f28', lx + 1, y - 9, 3, 9); }
    ['#d92262', '#edbd1c', '#343a86', '#35683f'].forEach((c, i) => {
      px(ctx, LINE, x + 4 + i * 8, y - 27, 7, 9);
      px(ctx, '#dfe9ea', x + 5 + i * 8, y - 26, 5, 7);
      px(ctx, c, x + 5 + i * 8, y - 23, 5, 4);
    });
    px(ctx, '#fff8e4', x + 37, y - 19, 8, 5);
    px(ctx, '#3a2721', x + 39, y - 17, 4, 1);
  },
});

const npc = (look: typeof DOCENT, x: number, y: number, dir: 'down' | 'left' | 'right'): Thing => ({
  y,
  draw: (ctx, t) => drawPerson(ctx, look, x, y - (Math.sin(t * 2.2) > 0.6 ? 1 : 0), dir, 0),
});

function drawWindow(ctx: Ctx, x: number, y: number) {
  px(ctx, LINE, x - 1, y - 1, 42, 38);
  px(ctx, '#f6dfae', x, y, 40, 36);
  px(ctx, '#8fd0ea', x + 3, y + 3, 34, 30);
  px(ctx, '#c9ecf5', x + 3, y + 3, 34, 9);
  px(ctx, '#fffdf4', x + 8, y + 9, 11, 3);
  px(ctx, '#fffdf4', x + 11, y + 7, 6, 2);
  px(ctx, '#6b4a38', x + 28, y + 24, 3, 9);
  px(ctx, '#2f7038', x + 23, y + 16, 13, 9);
  px(ctx, '#2f7038', x + 25, y + 14, 9, 13);
  px(ctx, '#418a44', x + 24, y + 15, 8, 6);
  px(ctx, '#8cc870', x + 25, y + 15, 4, 2);
  px(ctx, '#4f8a45', x + 3, y + 28, 34, 5);
  px(ctx, '#f6dfae', x + 19, y, 2, 36);
  px(ctx, '#f6dfae', x, y + 17, 40, 2);
  px(ctx, '#b98a52', x - 2, y + 35, 44, 3);
}

export function buildInside(data: MuseumData, pixels: Map<string, HTMLCanvasElement>): World {
  const galleries: { title: string; wall: string; pieces: Piece[] }[] = [];
  for (const room of data.rooms) {
    const pieces = data.pieces.filter((p) => p.series === room.id);
    for (let i = 0; i < pieces.length; i += HANG.length) galleries.push({ title: room.title, wall: room.wall, pieces: pieces.slice(i, i + HANG.length) });
  }
  const rooms = [{ title: 'The back room', wall: 'green', pieces: [] as Piece[] }, ...galleries.reverse()];
  const rows = rooms.length * ROOM + 1;
  const [base, ctx] = sheet(COLS * T, rows * T);
  const world: World = {
    name: 'inside', cols: COLS, rows, solid: new Uint8Array(COLS * rows), base, things: [], spots: [], over: [], zones: [],
    start: [COLS * 8, rows * T - 22],
    exits: [{ x: DOOR[0] * T, y: rows * T - 9, w: 32, h: 12 }],
  };
  const block = (cx: number, cy: number, w = 1, h = 1) => {
    for (let y = cy; y < cy + h; y++) for (let x = cx; x < cx + w; x++) world.solid[y * COLS + x] = 1;
  };

  rooms.forEach((room, i) => {
    const top = i * ROOM;
    const wallTop = top * T;
    const floorTop = (top + WALL) * T;
    const door = i > 0;
    drawFloor(ctx, 0, floorTop, COLS * T, (ROOM - WALL) * T, i * 31 + 5);
    drawWall(ctx, wallTop, room.wall, door);
    ctx.fillStyle = 'rgb(40 14 24 / .28)';
    ctx.fillRect(0, floorTop, COLS * T, 4);
    drawRug(ctx, door ? floorTop : floorTop + 28, (ROOM - WALL) * T - (door ? 0 : 28), room.wall);
    block(0, top, COLS, WALL);
    if (door) for (let y = top; y < top + WALL; y++) for (const x of DOOR) world.solid[y * COLS + x] = 0;
    block(0, top, 1, ROOM);
    block(COLS - 1, top, 1, ROOM);
    if (door) world.over.push((c) => drawLintel(c, wallTop, room.wall));
    world.zones.push({ title: room.title, y: wallTop + WALL * T - 8 });

    const seats = room.pieces.length === 1 ? [138] : room.pieces.length === 2 ? [138, 278] : HANG;
    room.pieces.forEach((piece, k) => {
      const art = pixels.get(piece.id)!;
      const cx = seats[k];
      const hit = hang(ctx, art, cx, wallTop);
      world.spots.push({ x: cx, y: floorTop + 13, hit, label: `Look at ${piece.title}`, marker: [cx, hit[1] - 4], piece, pixels: art });
    });

    if (door) {
      const flip = i % 2;
      world.things.push(bench(5 * T, (top + 9) * T), bench(18 * T, (top + 9) * T));
      block(5, top + 8, 3); block(18, top + 8, 3);
      world.things.push(plant(1.5 * T, (top + (flip ? 6 : 10)) * T + 12, i + 3), plant(24.5 * T, (top + (flip ? 10 : 6)) * T + 12, i + 40));
      block(1, top + (flip ? 6 : 10)); block(24, top + (flip ? 10 : 6));
    }
  });

  drawWindow(ctx, 46, 20);
  drawWindow(ctx, 330, 20);
  world.things.push(table(18 * T, 7 * T), cat(20 * T, 9 * T + 8), plant(24.5 * T, 9 * T + 12, 77), plant(1.5 * T, 6 * T + 12, 90));
  block(18, 5, 3, 2); block(19, 9, 2); block(24, 9); block(1, 6);
  world.spots.push(
    { x: 20 * T, y: 10 * T + 13, hit: [19 * T, 8 * T, 34, 28], label: 'Pet the cat', marker: [20 * T, 8 * T + 6], talk: { who: 'Cat', lines: ['Prrrrrrrr.'] } },
  );

  const firstFloor = (rows - 1) * T;
  world.things.push(npc(DOCENT, 9.5 * T, firstFloor - 9, 'right'));
  block(9, rows - 2);
  world.spots.push({ x: 10.7 * T, y: firstFloor - 6, hit: [9 * T, firstFloor - 36, 18, 32], label: 'Ask the guide', marker: [9.5 * T, firstFloor - 38], talk: { who: 'Guide', lines: [`Welcome in! There are ${data.pieces.length} pieces on these walls.`, 'Walk up close to one and it turns back into the real thing.', 'There is a cat all the way up at the end.'] } });

  px(ctx, '#140d18', 0, firstFloor, COLS * T, T);
  px(ctx, '#e8c98f', 0, firstFloor, COLS * T, 2);
  px(ctx, '#8a5636', 0, firstFloor + 2, COLS * T, 2);
  px(ctx, '#d9b27a', DOOR[0] * T, firstFloor, 32, T);
  px(ctx, '#f6dfae', DOOR[0] * T + 2, firstFloor + 2, 28, 10);
  block(0, rows - 1, COLS);
  for (const x of DOOR) world.solid[(rows - 1) * COLS + x] = 0;
  px(ctx, '#140d18', 0, 0, 12, rows * T);
  px(ctx, '#140d18', COLS * T - 12, 0, 12, rows * T);
  px(ctx, '#8a5636', 12, 0, 4, rows * T);
  px(ctx, '#e8c98f', 12, 0, 1, rows * T);
  px(ctx, '#8a5636', COLS * T - 16, 0, 4, rows * T);
  px(ctx, '#e8c98f', COLS * T - 13, 0, 1, rows * T);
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
    exits: [{ x: mid - 12, y: 11 * T - 6, w: 24, h: 8 }],
  };
  const block = (cx: number, cy: number, w = 1, h = 1) => {
    for (let y = cy; y < cy + h; y++) for (let x = cx; x < cx + w; x++) world.solid[y * cols + x] = 1;
  };

  px(ctx, '#5f9a48', 0, 0, cols * T, rows * T);
  for (let i = 0; i < 1500; i++) {
    const x = rand() * cols * T;
    const y = rand() * rows * T;
    const c = rand() > 0.5 ? '#71ad54' : '#4f883e';
    px(ctx, c, x, y, 1, 3);
    px(ctx, c, x + 2, y + 1, 1, 2);
  }
  for (let y = 10.5 * T; y < rows * T; y++) {
    const edge = 23 + Math.round(Math.sin(y / 7) * 1.5 + Math.sin(y / 3) * 0.8);
    px(ctx, '#a87843', mid - edge - 1, y, edge * 2 + 2);
    px(ctx, '#dcb277', mid - edge, y, edge * 2);
  }
  for (let i = 0; i < 90; i++) {
    const x = mid - 20 + rand() * 38;
    const y = 11 * T + rand() * 13 * T;
    px(ctx, rand() > 0.5 ? '#c4955b' : '#efcc94', x, y, 3, 2);
  }
  for (let i = 0; i < 70; i++) {
    const x = rand() * cols * T;
    const y = 11 * T + rand() * 12 * T;
    if (Math.abs(x - mid) < 34) continue;
    const c = ['#f26a97', '#fffdf4', '#f3d255', '#7a80d6'][Math.floor(rand() * 4)];
    px(ctx, '#3f7332', x + 1, y + 2, 1, 3);
    px(ctx, c, x, y, 3, 1); px(ctx, c, x + 1, y - 1, 1, 3); px(ctx, '#c98f14', x + 1, y);
  }

  const pond = [25 * T, 17.5 * T];
  for (let y = -30; y <= 30; y++) {
    const half = Math.round(Math.sqrt(1 - (y / 31) ** 2) * 52 + Math.sin(y / 4) * 2);
    px(ctx, '#c9b27c', pond[0] - half - 3, pond[1] + y, half * 2 + 6);
  }
  for (let y = -27; y <= 27; y++) {
    const half = Math.round(Math.sqrt(1 - (y / 28) ** 2) * 49 + Math.sin(y / 4) * 2);
    px(ctx, y < -20 ? '#2b6a86' : '#3f8fb0', pond[0] - half, pond[1] + y, half * 2);
  }
  for (const [x, y] of [[-24, 6], [14, 13], [26, -8]]) {
    px(ctx, '#2c6d3b', pond[0] + x, pond[1] + y, 13, 7);
    px(ctx, '#56a052', pond[0] + x + 1, pond[1] + y, 11, 5);
    px(ctx, '#f7a8c3', pond[0] + x + 4, pond[1] + y - 2, 5, 4);
    px(ctx, '#fffdf4', pond[0] + x + 5, pond[1] + y - 3, 3, 3);
  }
  block(22, 16, 6, 3);
  world.over.push((c, t) => {
    for (let i = 0; i < 6; i++) {
      const x = pond[0] - 36 + ((i * 29) % 68);
      const y = pond[1] - 16 + ((i * 17) % 34);
      if (Math.sin(t * 1.4 + i * 1.7) > 0) px(c, '#a7dcec', x, y, 7, 1);
    }
  });

  const left = 6 * T;
  const width = 20 * T;
  const eaves = 5 * T;
  const foot = 11 * T;
  for (let y = 0; y < eaves - 6; y++) {
    const inset = Math.max(0, 26 - Math.floor(y / 2));
    const course = Math.floor(y / 6);
    px(ctx, LINE, left + inset - 7, y + 6, width - inset * 2 + 14);
    px(ctx, y % 6 === 5 ? '#23275f' : course % 2 ? '#3d4496' : '#343a86', left + inset - 6, y + 6, width - inset * 2 + 12);
    if (y % 6 !== 5) for (let x = left + inset - 6 + (course % 2) * 6; x < left + width - inset + 4; x += 12) px(ctx, '#23275f', x, y + 6);
  }
  px(ctx, LINE, left - 8, eaves, width + 16, 7);
  px(ctx, '#f6dfae', left - 7, eaves + 1, width + 14, 3);
  px(ctx, '#b98a52', left - 7, eaves + 4, width + 14, 2);
  px(ctx, LINE, left - 1, eaves + 7, width + 2, foot - eaves - 7);
  px(ctx, '#f0e08a', left, eaves + 7, width, foot - eaves - 7);
  for (let y = eaves + 9; y < foot - 12; y += 8) {
    for (let x = left + ((y / 8) % 2 ? 0 : 9); x < left + width - 2; x += 18) px(ctx, '#ddc966', x, y, 1, 7);
    px(ctx, '#ddc966', left, y + 7, width, 1);
  }
  px(ctx, '#d0bb58', left, eaves + 7, width, 3);
  px(ctx, '#7d6a5c', left, foot - 11, width, 11);
  px(ctx, '#a39080', left, foot - 11, width, 2);
  for (let x = left + 10; x < left + width; x += 22) px(ctx, '#5c4a40', x, foot - 9, 1, 9);

  const panes: [number, number][] = [];
  for (const wx of [left + 18, left + 68, left + width - 98, left + width - 48]) {
    const wy = eaves + 24;
    px(ctx, LINE, wx - 2, wy - 6, 34, 50);
    px(ctx, '#fffdf4', wx - 1, wy - 5, 32, 48);
    px(ctx, '#5a3d6b', wx + 2, wy - 2, 26, 42);
    px(ctx, '#ffd98a', wx + 3, wy, 24, 39);
    px(ctx, '#ffebb8', wx + 3, wy, 24, 12);
    px(ctx, '#fffdf4', wx + 14, wy - 2, 2, 42);
    px(ctx, '#fffdf4', wx + 2, wy + 15, 26, 2);
    px(ctx, LINE, wx - 4, wy + 42, 38, 8);
    px(ctx, '#8a5636', wx - 3, wy + 43, 36, 6);
    for (let i = 0; i < 9; i++) { px(ctx, '#3f7332', wx - 2 + i * 4, wy + 38, 3, 5); px(ctx, ['#f26a97', '#d92262', '#f3d255'][i % 3], wx - 2 + i * 4, wy + 36 + (i % 2), 3, 3); }
    panes.push([wx + 15, wy + 20]);
  }

  px(ctx, LINE, mid - 24, eaves + 32, 48, foot - eaves - 32);
  px(ctx, '#fffdf4', mid - 23, eaves + 33, 46, foot - eaves - 33);
  px(ctx, '#7f1540', mid - 17, eaves + 39, 34, foot - eaves - 39);
  for (const dx of [-16, 1]) {
    px(ctx, '#d92262', mid + dx, eaves + 40, 15, foot - eaves - 41);
    px(ctx, '#ffd98a', mid + dx + 3, eaves + 44, 9, 16);
    px(ctx, '#9e1248', mid + dx + 3, eaves + 66, 9, 18);
  }
  px(ctx, '#f3d255', mid - 4, eaves + 64, 2, 4);
  px(ctx, '#f3d255', mid + 2, eaves + 64, 2, 4);
  px(ctx, LINE, mid - 40, eaves + 11, 80, 19);
  px(ctx, '#2f6b40', mid - 39, eaves + 12, 78, 17);
  px(ctx, '#5f9a58', mid - 39, eaves + 12, 78, 1);
  pixelText(ctx, data.name.length * 4 <= 74 ? data.name : 'MUSEUM', mid, eaves + 18, '#f5ec94');
  px(ctx, '#7d6a5c', mid - 27, foot - 3, 54, 7);
  px(ctx, '#c0ad9b', mid - 27, foot - 3, 54, 3);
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
      px(ctx, rand() > 0.5 ? '#418a44' : '#2f7038', lx, ly, 3, 1);
      px(ctx, '#2f7038', lx + 1, ly + 1);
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
    px(ctx, LINE, x * T, y - 12, 16, 4); px(ctx, '#fffdf4', x * T, y - 11, 16, 2);
    px(ctx, LINE, x * T + 5, y - 17, 6, 18); px(ctx, '#fffdf4', x * T + 6, y - 16, 4, 16); px(ctx, '#cfc7ae', x * T + 9, y - 16, 1, 16);
  }
  block(0, 23, cols); block(0, 11, 1, 13); block(cols - 1, 11, 1, 13);

  const box = [19.5 * T, 13 * T];
  world.things.push({
    y: box[1],
    draw(c) {
      px(c, LINE, box[0] - 2, box[1] - 14, 5, 15); px(c, '#8a5636', box[0] - 1, box[1] - 14, 3, 14);
      px(c, LINE, box[0] - 9, box[1] - 25, 19, 13); px(c, '#343a86', box[0] - 8, box[1] - 24, 17, 11);
      px(c, '#6e76c8', box[0] - 8, box[1] - 24, 17, 2); px(c, '#fffdf4', box[0] - 5, box[1] - 19, 8, 4);
      px(c, '#d92262', box[0] + 9, box[1] - 28, 2, 9); px(c, '#d92262', box[0] + 10, box[1] - 28, 5, 4);
    },
  });
  block(19, 12);
  world.spots.push({ x: box[0], y: box[1] + 11, hit: [box[0] - 10, box[1] - 28, 24, 30], label: 'Write to the artist', marker: [box[0], box[1] - 30], href: `${data.about}#contact` });

  const hour = new Date().getHours();
  const night = hour < 6 || hour >= 19;
  const dusk = hour >= 17 && hour < 19;
  if (night) world.tint = 'rgb(30 28 104 / .36)';
  else if (dusk) world.tint = 'rgb(214 84 60 / .18)';
  world.over.push((c) => {
    if (night || dusk) {
      c.globalCompositeOperation = 'lighter';
      for (const [x, y] of [...panes, [mid, eaves + 52] as [number, number]]) {
        for (const [r, a] of [[14, 0.16], [24, 0.09], [36, 0.05]]) {
          c.fillStyle = `rgb(255 190 90 / ${night ? a * 1.6 : a})`;
          c.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
      c.globalCompositeOperation = 'source-over';
    }
  });
  return world;
}
