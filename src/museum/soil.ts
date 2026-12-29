import { px, type Ctx } from './art';
import { LINE } from './critters';
import type { Bed, Plot } from './garden';
import { drawCrop } from './items';
import { T, inView, type Thing } from './kit';

export function drawBed(ctx: Ctx, { cx, cy, w, h }: Bed, rand: () => number) {
  const [sx, sy, sw, sh] = [cx * T, cy * T, w * T, h * T];
  px(ctx, '#7f9f63', sx - 4, sy - 4, sw + 8, sh + 8); px(ctx, '#c99f75', sx - 2, sy - 2, sw + 4, sh + 4); px(ctx, '#d6ae82', sx, sy, sw, sh);
  for (let i = 0; i < (sw * sh) / 63; i++) px(ctx, rand() > 0.5 ? '#c59a70' : '#e2bd93', sx + rand() * (sw - 3), sy + rand() * (sh - 2), 3, 1);
  for (let x = sx - 6; x < sx + sw + 4; x += 11) for (const y of [sy - 8, sy + sh + 1]) { px(ctx, LINE, x, y, 9, 7); px(ctx, '#cdbfca', x + 1, y + 1, 7, 5); px(ctx, '#e5d9e1', x + 1, y + 1, 7, 2); }
}

export function drawTilled(c: Ctx, plots: Record<string, Plot>) {
  for (const at in plots) {
    const plot = plots[at];
    const comma = at.indexOf(',');
    const [x, y] = [Number(at.slice(0, comma)) * T, Number(at.slice(comma + 1)) * T];
    if (!inView(x, y, T, T)) continue;
    const [main, light, dark] = plot.wet ? ['#6f4a42', '#85594c', '#5b3a37'] : ['#a57352', '#bd8a65', '#8d5f45'];
    px(c, main, x + 1, y + 1, 14, 14); px(c, main, x, y + 2, 16, 12);
    for (let v = 3; v < 14; v += 4) { px(c, light, x + 1, y + v, 14, 1); px(c, dark, x + 1, y + v + 1, 14, 1); }
  }
}

export const cropRows = ({ cx, cy, w, h }: Bed, plots: () => Record<string, Plot>, walker: { x: number; y: number }): Thing[] =>
  Array.from({ length: h }, (_, r) => {
    const y = (cy + r + 1) * T - 3;
    const keys = Array.from({ length: w }, (_, i) => `${cx + i},${cy + r}`);
    return {
      y,
      draw(c, t) {
        if (!inView(cx * T - 8, y - 34, w * T + 16, 40)) return;
        const now = plots();
        keys.forEach((at, i) => {
          const plot = now[at];
          if (!plot?.crop) return;
          const x = (cx + i) * T;
          const close = Math.abs(walker.x - x - 8) < 11 && Math.abs(walker.y - y) < 9;
          drawCrop(c, plot, x, y, close ? (walker.x < x + 8 ? 2 : -2) : Math.sin(t * 1.3 + (cx + i) * 1.9 + cy + r) > 0.7 ? 1 : 0);
          if (plot.gold) {
            c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgb(255 200 60 / ${0.3 + Math.sin(t * 5 + i) * 0.12})`; c.fillRect(x - 1, y - 21, 18, 21); c.restore();
            for (let k = 0; k < 3; k++) { const a = t * 2 + k * 2.1; const [sx, sy] = [x + 8 + Math.round(Math.cos(a) * 10), y - 11 + Math.round(Math.sin(a * 1.3) * 9)]; px(c, '#fff1ab', sx, sy - 2, 1, 5); px(c, '#fff1ab', sx - 2, sy, 5, 1); }
          } else if (plot.stage === 3 && Math.sin(t * 3 + (cx + i) * 2 + cy + r) > 0.86) { px(c, '#fffaf0', x + 13, y - 19, 1, 5); px(c, '#fffaf0', x + 11, y - 17, 5, 1); }
        });
      },
    };
  });
