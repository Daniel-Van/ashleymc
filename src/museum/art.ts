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

export const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
export const glide = (t: number) => 1 - (1 - t) ** 3;
// The way from one point to another.
export const facing = (dx: number, dy: number): Dir => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');

// Remembers what was drawn before, so it is only ever drawn once. Forgets everything when full.
export function kept<V>(most: number) {
  const all = new Map<string, V>();
  return (key: string, make: () => V): V => {
    let value = all.get(key);
    if (value === undefined) {
      if (all.size >= most) all.clear();
      all.set(key, (value = make()));
    }
    return value;
  };
}

// Paints every pixel that passes the test, a whole run at a time.
export function fillWhere(ctx: Ctx, color: string, [x0, y0, x1, y1]: [number, number, number, number], test: (x: number, y: number) => boolean) {
  for (let y = y0; y < y1; y++) {
    let from = -1;
    for (let x = x0; x <= x1; x++) {
      const on = x < x1 && test(x, y);
      if (on && from < 0) from = x;
      else if (!on && from >= 0) { px(ctx, color, from, y, x - from); from = -1; }
    }
  }
}

// The edge of a path. Whole pixels are looked up, because working them out is slow.
export function waves(size: number) {
  const at = (v: number) => Math.sin(v / 7) * 1.5 + Math.sin(v / 3) * 0.8;
  const all = Float64Array.from({ length: size }, (_, v) => at(v));
  return (v: number) => all[v] ?? at(v);
}

export function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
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
  const centers = new Float64Array(count * 3);
  for (let i = 0; i < count; i++) {
    const o = Math.floor(((i + 0.5) / count) * w * h) * 4;
    centers[i * 3] = d[o]; centers[i * 3 + 1] = d[o + 1]; centers[i * 3 + 2] = d[o + 2];
  }
  const nearest = (r: number, g: number, b: number) => {
    let best = 0;
    let least = Infinity;
    for (let i = 0; i < count * 3; i += 3) {
      const [dr, dg, db] = [r - centers[i], g - centers[i + 1], b - centers[i + 2]];
      const dist = dr * dr * 0.3 + dg * dg * 0.5 + db * db * 0.2;
      if (dist < least) { least = dist; best = i; }
    }
    return best;
  };
  const sums = new Float64Array(count * 3);
  const found = new Uint32Array(count);
  for (let round = 0; round < 6; round++) {
    sums.fill(0);
    found.fill(0);
    for (let o = 0; o < d.length; o += 4) {
      const i = nearest(d[o], d[o + 1], d[o + 2]);
      sums[i] += d[o]; sums[i + 1] += d[o + 1]; sums[i + 2] += d[o + 2]; found[i / 3]++;
    }
    for (let i = 0; i < count * 3; i++) if (found[Math.floor(i / 3)]) centers[i] = sums[i] / found[Math.floor(i / 3)];
  }
  for (let o = 0; o < d.length; o += 4) {
    const i = nearest(d[o], d[o + 1], d[o + 2]);
    d[o] = centers[i]; d[o + 1] = centers[i + 1]; d[o + 2] = centers[i + 2]; d[o + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

export function gardenTree(seed: number): HTMLCanvasElement {
  const [canvas, ctx] = sheet(64, 80);
  const rand = random(seed);
  for (let y = 40; y < 78; y++) {
    const w = y > 73 ? 10 + (y - 73) * 2 : 8;
    px(ctx, '#4d3048', 32 - w / 2 - 1, y, w + 2);
    px(ctx, '#a17a62', 32 - w / 2, y, w);
    px(ctx, '#bd9372', 32 - w / 2 + 1, y, 2);
    if (rand() > 0.6) px(ctx, '#83614f', 31 + rand() * 3, y, 2);
  }
  const clumps = [[32, 17, 14], [17, 27, 13], [47, 27, 13], [32, 31, 17], [13, 39, 10], [51, 39, 10], [26, 43, 11], [40, 43, 11]];
  const disc = (cx: number, cy: number, r: number, color: string) => {
    for (let y = -r; y <= r; y++) {
      const half = Math.floor(Math.sqrt(r * r - y * y) + (rand() - 0.5) * 1.6);
      if (half > 0) px(ctx, color, cx - half, cy + y, half * 2);
    }
  };
  clumps.forEach(([x, y, r]) => disc(x, y, r + 1, '#50845f'));
  clumps.forEach(([x, y, r]) => disc(x, y, r, '#74ad74'));
  clumps.forEach(([x, y, r]) => disc(x - 1, y - 2, r - 2, '#86bc7c'));
  clumps.forEach(([x, y, r]) => disc(x - 3, y - 5, Math.floor(r * 0.58), '#9bca83'));
  for (let i = 0; i < 95; i++) {
    const [x, y, r] = clumps[Math.floor(rand() * clumps.length)];
    const a = rand() * 7;
    const q = Math.sqrt(rand()) * (r - 3);
    const lx = x + Math.cos(a) * q;
    const ly = y + Math.sin(a) * q;
    const color = ly < y - 2 ? '#b6dd90' : ly > y + 3 ? '#669e70' : '#9bca83';
    px(ctx, color, lx, ly, 3);
    px(ctx, color, lx + 1, ly + 1);
  }
  return canvas;
}

const TINY: Record<string, string> = { H: '557555', I: '722227', L: '444447', O: '255552' };

export function tinyText(ctx: Ctx, text: string, cx: number, y: number, color: string) {
  let x = Math.round(cx - (text.length * 4 - 1) / 2);
  for (const c of text) {
    [...TINY[c]].forEach((row, r) => { for (let b = 0; b < 3; b++) if (Number(row) & (4 >> b)) px(ctx, color, x + b, y + r); });
    x += 4;
  }
}

// Seven rows a letter, each a base-32 number whose five bits are the pixels.
const GLYPHS: Record<string, string> = {
  A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhe', H: 'hhhvhhh', I: 's88888s', J: '72222ic', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh',
  N: 'hhpljhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih', S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllla', X: 'hha4ahh', Y: 'hhha444', Z: 'v1248gv',
  0: 'ehjlphe', 1: '8o8888s', 2: 'eh1248v', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c', '.': '00000oo', '!': 'ggggg0g', '?': 'eh12404', '\'': 'gg00000', '+': '044v440', ' ': '0000000',
};
const WIDTHS: Record<string, number> = { I: 3, 1: 3, '.': 2, '!': 1, '\'': 1, ' ': 2 };
const letters = (text: string) => [...text.normalize('NFD').toUpperCase()].filter((c) => GLYPHS[c]);
export const textWidth = (text: string) => letters(text).reduce((w, c) => w + (WIDTHS[c] ?? 5) + 1, -1);

const words = kept<HTMLCanvasElement>(300);
export function pixelText(ctx: Ctx, text: string, cx: number, y: number, color: string) {
  const image = words(color + text, () => {
    const all = letters(text);
    const [canvas, c] = sheet(Math.max(1, textWidth(text) + 5), 7);
    let x = 0;
    for (const letter of all) {
      for (let r = 0; r < 7; r++) { const bits = parseInt(GLYPHS[letter][r], 32); for (let b = 0; b < 5; b++) if (bits & (16 >> b)) px(c, color, x + b, r); }
      x += (WIDTHS[letter] ?? 5) + 1;
    }
    return canvas;
  });
  ctx.drawImage(image, Math.round(cx - (image.width - 5) / 2), Math.round(y));
}
