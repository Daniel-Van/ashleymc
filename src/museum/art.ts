export type Ctx = CanvasRenderingContext2D;
export type Dir = 'up' | 'down' | 'left' | 'right';

export function sheet(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: false })!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
}

export const px = (ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

export function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const FRONT = [
  '................',
  '....oooooooo....',
  '...ohhHHhhhho...',
  '..ohhHHhhhhhho..',
  '..ohhhhhhhhhho..',
  '..ohhhhhhhhhho..',
  '..ohhshhhsshho..',
  '..ohssssssssho..',
  '..ohssessessho..',
  '..ohsSessesSho..',
  '...osssssssso...',
  '....osssssso....',
  '...occcccccco...',
  '..occcCccCccco..',
  '..ocCccccccCco..',
  '..osCccccccCso..',
  '...oCccccccCo...',
  '...oCCccccCCo...',
  '....oooooooo....',
];
const BACK = [
  ...FRONT.slice(0, 6),
  '..ohhhhhhhhhho..',
  '..ohhhhhhhhhho..',
  '..ohhhhhhhhhho..',
  '..ohhhhhhhhhho..',
  '...ohhhhhhhho...',
  '....ohhhhhho....',
  ...FRONT.slice(12),
];
const SIDE = [
  '................',
  '.....ooooooo....',
  '....ohhHHhhho...',
  '...ohhHHhhhhho..',
  '...ohhhhhhhhho..',
  '...ohhhhhhhhho..',
  '...ohhhhhhssso..',
  '...ohhhhssssso..',
  '...ohhhhssesso..',
  '...ohhhhssesso..',
  '....ohhsssssso..',
  '.....osssssso...',
  '....occcccco....',
  '....occccccco...',
  '....occCCccco...',
  '....occCCccco...',
  '....occsSccco...',
  '....oCccccCCo...',
  '....ooooooooo...',
];

export interface Look { h: string; H: string; s: string; S: string; c: string; C: string; p: string; b: string }

export const VISITOR: Look = { h: '#6b3d2a', H: '#94593a', s: '#f0c39a', S: '#df9d78', c: '#edbd1c', C: '#bf8a12', p: '#3b4a86', b: '#4a2c22' };
export const DOCENT: Look = { h: '#b9b3a8', H: '#dedad0', s: '#b87d56', S: '#9a6142', c: '#2f6b40', C: '#1f4a2c', p: '#3a2c3c', b: '#221a22' };

const OUTLINE = '#2c1a22';
const people = new Map<string, HTMLCanvasElement>();

function person(look: Look, dir: Dir, step: number): HTMLCanvasElement {
  const key = look.c + dir + step;
  const known = people.get(key);
  if (known) return known;
  const [canvas, ctx] = sheet(16, 26);
  const side = dir === 'left' || dir === 'right';
  if (dir === 'left') {
    ctx.translate(16, 0);
    ctx.scale(-1, 1);
  }
  const lift = step === 1 || step === 3 ? 1 : 0;
  const leg = (x: number, raised: boolean) => {
    const top = 19;
    const height = raised ? 3 : 4;
    px(ctx, OUTLINE, x - 1, top, 5, height + 3);
    px(ctx, look.p, x, top, 3, height);
    px(ctx, look.b, x, top + height, 3, 2);
  };
  if (side) {
    if (step === 1) { leg(5, true); leg(9, false); }
    else if (step === 3) { leg(9, true); leg(5, false); }
    else leg(7, false);
  } else {
    leg(4, step === 1);
    leg(9, step === 3);
  }
  const rows = side ? SIDE : dir === 'up' ? BACK : FRONT;
  const colors: Record<string, string> = { ...(look as unknown as Record<string, string>), o: OUTLINE, e: OUTLINE };
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => ch !== '.' && px(ctx, colors[ch], x, y + 1 - lift));
  });
  people.set(key, canvas);
  return canvas;
}

export function drawPerson(ctx: Ctx, look: Look, x: number, y: number, dir: Dir, step: number) {
  ctx.fillStyle = 'rgb(20 10 30 / .28)';
  ctx.fillRect(Math.round(x) - 6, Math.round(y) - 2, 12, 3);
  ctx.fillRect(Math.round(x) - 4, Math.round(y) - 3, 8, 5);
  ctx.drawImage(person(look, dir, step), Math.round(x) - 8, Math.round(y) - 25);
}

export function pixelate(image: HTMLImageElement, w: number, h: number): HTMLCanvasElement {
  const [canvas, ctx] = sheet(w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = 'saturate(1.2) contrast(1.08)';
  ctx.drawImage(image, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const d = data.data;
  const count = 20;
  const centers = Array.from({ length: count }, (_, i) => {
    const o = Math.floor(((i + 0.5) / count) * w * h) * 4;
    return [d[o], d[o + 1], d[o + 2]];
  });
  const nearest = (o: number) => {
    let best = 0;
    let least = Infinity;
    centers.forEach(([r, g, b], i) => {
      const dist = (d[o] - r) ** 2 * 0.3 + (d[o + 1] - g) ** 2 * 0.5 + (d[o + 2] - b) ** 2 * 0.2;
      if (dist < least) { least = dist; best = i; }
    });
    return best;
  };
  for (let round = 0; round < 6; round++) {
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (let o = 0; o < d.length; o += 4) {
      const s = sums[nearest(o)];
      s[0] += d[o]; s[1] += d[o + 1]; s[2] += d[o + 2]; s[3]++;
    }
    sums.forEach((s, i) => { if (s[3]) centers[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  for (let o = 0; o < d.length; o += 4) {
    const [r, g, b] = centers[nearest(o)];
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

export function gardenTree(seed: number): HTMLCanvasElement {
  const [canvas, ctx] = sheet(64, 80);
  const rand = random(seed);
  for (let y = 40; y < 78; y++) {
    const w = y > 73 ? 10 + (y - 73) * 2 : 8;
    px(ctx, '#2c1a22', 32 - w / 2 - 1, y, w + 2);
    px(ctx, '#6b4a38', 32 - w / 2, y, w);
    px(ctx, '#8d6850', 32 - w / 2 + 1, y, 2);
    if (rand() > 0.6) px(ctx, '#4b3228', 31 + rand() * 3, y, 2);
  }
  const clumps = [[32, 17, 14], [17, 27, 13], [47, 27, 13], [32, 31, 17], [13, 39, 10], [51, 39, 10], [26, 43, 11], [40, 43, 11]];
  const disc = (cx: number, cy: number, r: number, color: string) => {
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y) + (rand() - 0.5) * 1.6);
      if (half > 0) px(ctx, color, cx - half, cy + y, half * 2);
    }
  };
  clumps.forEach(([x, y, r]) => disc(x, y, r + 1, '#1f4a2a'));
  clumps.forEach(([x, y, r]) => disc(x, y, r, '#2f7038'));
  clumps.forEach(([x, y, r]) => disc(x - 1, y - 2, r - 2, '#418a44'));
  clumps.forEach(([x, y, r]) => disc(x - 3, y - 5, Math.floor(r * 0.58), '#5da652'));
  for (let i = 0; i < 95; i++) {
    const [x, y, r] = clumps[Math.floor(rand() * clumps.length)];
    const a = rand() * 7;
    const q = Math.sqrt(rand()) * (r - 3);
    const lx = x + Math.cos(a) * q;
    const ly = y + Math.sin(a) * q;
    const color = ly < y - 2 ? '#8cc870' : ly > y + 3 ? '#28602f' : '#5da652';
    px(ctx, color, lx, ly, 3);
    px(ctx, color, lx + 1, ly + 1);
  }
  return canvas;
}

const GLYPHS: Record<string, string> = {
  A: '757755', B: '656557', C: '344443', D: '655556', E: '746447', F: '746444', G: '345553', H: '557555', I: '722227', J: '111153', K: '556655', L: '444447', M: '577555', N: '655555', O: '255552', P: '656444', Q: '255563', R: '656655', S: '342116', T: '722222', U: '555557', V: '555552', W: '555775', X: '552255', Y: '552222', Z: '712447',
};

export function pixelText(ctx: Ctx, text: string, cx: number, y: number, color: string) {
  const letters = [...text.toUpperCase()].filter((c) => c === ' ' || GLYPHS[c]);
  let x = Math.round(cx - (letters.length * 4 - 1) / 2);
  for (const c of letters) {
    if (c !== ' ') {
      [...GLYPHS[c]].forEach((row, r) => {
        for (let b = 0; b < 3; b++) if (Number(row) & (4 >> b)) px(ctx, color, x + b, y + r);
      });
    }
    x += 4;
  }
}
