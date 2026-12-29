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
  for (const [x, y] of [[14, 30], [44, 22], [30, 40], [52, 38], [27, 14]]) {
    px(ctx, '#4d3048', x - 1, y - 1, 5, 5);
    px(ctx, '#ef717b', x, y, 3, 3);
    px(ctx, '#f5a4a5', x, y);
  }
  return canvas;
}

const GLYPHS: Record<string, string> = {
  A: '757755', B: '656557', C: '344443', D: '655556', E: '746447', F: '746444', G: '345553', H: '557555', I: '722227', J: '111153', K: '556655', L: '444447', M: '577555', N: '655555', O: '255552', P: '656444', Q: '255563', R: '656655', S: '342116', T: '722222', U: '555557', V: '555552', W: '555775', X: '552255', Y: '552222', Z: '712447',
};

export function pixelText(ctx: Ctx, text: string, cx: number, y: number, color: string) {
  const letters = [...text.normalize('NFD').toUpperCase()].filter((c) => c === ' ' || GLYPHS[c]);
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
