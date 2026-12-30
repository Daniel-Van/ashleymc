import { sheet, px, type Ctx } from './art';
import { LINE, blob, blobs } from './critters';

export const BATH = 27;
export const BED = 28;
export const CLOG = 12;

const paint = (w: number, h: number, draw: (c: Ctx) => void) => { const [canvas, c] = sheet(w, h); draw(c); return canvas; };

export const POOP = paint(13, 13, (c) => {
  blobs(c, [[6, 10, 5, 2, '#8a5a3c'], [6, 7, 4, 2, '#8a5a3c'], [6, 4, 2, 2, '#8a5a3c']]);
  px(c, LINE, 7, 1, 2, 1); px(c, '#b07a52', 4, 3, 2, 1); px(c, '#b07a52', 3, 6, 2, 1); px(c, '#b07a52', 2, 9, 2, 1);
  px(c, '#fffaf4', 4, 7, 2, 2); px(c, '#fffaf4', 8, 7, 2, 2); px(c, LINE, 5, 8); px(c, LINE, 8, 8); px(c, '#f5a0b0', 6, 10, 2, 1);
});

export function drawMess(c: Ctx, x: number, y: number) {
  blob(c, x, y - 18, 6, 3, '#7a4f35'); blob(c, x - 1, y - 18, 3, 1, '#9a6a48');
  blob(c, x + 1, y + 5, 19, 5, '#7a4f3599'); blob(c, x - 3, y + 4, 12, 3, '#9a6a4899');
  for (const [dx, dy] of [[-20, 2], [15, 6], [-6, 9], [27, 14]]) c.drawImage(POOP, x + dx - 6, y + dy - 10);
}

export function drawFoam(c: Ctx, x: number, y: number, wide: number) {
  blobs(c, [[x - wide, y + 1, 3, 2, '#ffffff'], [x + wide, y + 1, 3, 2, '#ffffff'], [x, y - 1, wide, 3, '#ffffff']]);
  px(c, '#d5f0ee', x - 2, y, 3, 1); px(c, '#d5f0ee', x + 3, y + 1, 2, 1);
}

const ring = (c: Ctx, x: number, y: number, r: number) => {
  for (let v = -r; v <= r; v++) {
    const half = Math.round(Math.sqrt(r * r - v * v));
    const next = Math.abs(v) === r ? -1 : Math.round(Math.sqrt(Math.max(0, r * r - (Math.abs(v) + 1) ** 2)));
    px(c, 'rgb(255 255 255 / .5)', x - half, y + v, half * 2 + 1);
    const edge = Math.max(1, half - next);
    px(c, '#6fb4cf', x - half, y + v, edge); px(c, '#6fb4cf', x + half - edge + 1, y + v, edge);
  }
  px(c, '#f9c8d1', x + 1, y + Math.max(1, r - 2), Math.max(1, r - 2), 1); px(c, '#ffffff', x - Math.ceil(r / 2), y - Math.ceil(r / 2), 2, 2);
};

export function drawBubbles(c: Ctx, x: number, y: number, t: number, still: boolean) {
  for (let i = 0; i < 9; i++) {
    const k = still ? (i * 0.37) % 0.9 : (t * (0.2 + (i % 3) * 0.05) + i * 0.37) % 1;
    const bx = Math.round(x - 26 + ((i * 23) % 53) + Math.sin(k * 7 + i) * 4);
    const by = Math.round(y - 24 - k * 46);
    const r = 3 + ((i * 2) % 4);
    if (k < 0.92) ring(c, bx, by, k < 0.12 ? 1 : r);
    else for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) px(c, '#6fb4cf', bx + dx * (r + 1), by + dy * (r + 1), 2, 2);
  }
}
