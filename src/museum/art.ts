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

export function pixelText(ctx: Ctx, text: string, cx: number, y: number, color: string) {
  let x = Math.round(cx - textWidth(text) / 2);
  for (const c of letters(text)) {
    [...GLYPHS[c]].forEach((row, r) => { const bits = parseInt(row, 32); for (let b = 0; b < 5; b++) if (bits & (16 >> b)) px(ctx, color, x + b, y + r); });
    x += (WIDTHS[c] ?? 5) + 1;
  }
}
