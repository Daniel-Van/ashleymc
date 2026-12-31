import { px, sheet, type Ctx } from './art';
import { LINE } from './critters';
import type { Bed, Plot } from './garden';
import { drawCrop } from './items';
import { T, inView, sprite, type Thing } from './kit';

export function drawBed(ctx: Ctx, { cx, cy, w, h }: Bed, rand: () => number) {
  const [sx, sy, sw, sh] = [cx * T, cy * T, w * T, h * T];
  px(ctx, '#7f9f63', sx - 4, sy - 4, sw + 8, sh + 8); px(ctx, '#c99f75', sx - 2, sy - 2, sw + 4, sh + 4); px(ctx, '#d6ae82', sx, sy, sw, sh);
  for (let i = 0; i < (sw * sh) / 63; i++) px(ctx, rand() > 0.5 ? '#c59a70' : '#e2bd93', sx + rand() * (sw - 3), sy + rand() * (sh - 2), 3, 1);
  for (let x = sx - 6; x < sx + sw + 4; x += 11) for (const y of [sy - 8, sy + sh + 1]) { px(ctx, LINE, x, y, 9, 7); px(ctx, '#cdbfca', x + 1, y + 1, 7, 5); px(ctx, '#e5d9e1', x + 1, y + 1, 7, 2); }
}

const SOIL = [['#a57352', '#bd8a65', '#8d5f45'], ['#6f4a42', '#85594c', '#5b3a37']].map(([main, light, dark]) => sprite(T, T, (c) => {
  px(c, main, 1, 1, 14, 14); px(c, main, 0, 2, 16, 12);
  for (let v = 3; v < 14; v += 4) { px(c, light, 1, v, 14, 1); px(c, dark, 1, v + 1, 14, 1); }
}));

const keysOf = ({ cx, cy, w, h }: Bed) => Array.from({ length: w * h }, (_, i) => `${cx + (i % w)},${cy + Math.floor(i / w)}`);

// Each bed is one picture, painted again only when a square is dug, watered or dries.
export function tilled(beds: readonly Bed[], plots: () => Record<string, Plot>) {
  const all = beds.map((bed) => ({ bed, keys: keysOf(bed), picture: sheet(bed.w * T, bed.h * T), was: '' }));
  return (c: Ctx) => {
    const now = plots();
    for (const one of all) {
      const { bed: { cx, cy, w, h }, keys, picture: [canvas, p] } = one;
      if (!inView(cx * T, cy * T, w * T, h * T)) continue;
      let looks = '';
      for (const at of keys) { const plot = now[at]; looks += plot ? (plot.wet ? 2 : 1) : 0; }
      if (looks !== one.was) {
        one.was = looks;
        p.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < keys.length; i++) if (looks[i] !== '0') p.drawImage(SOIL[Number(looks[i]) - 1], (i % w) * T, Math.floor(i / w) * T);
      }
      if (/[12]/.test(looks)) c.drawImage(canvas, cx * T, cy * T);
    }
  };
}

export const cropRows = ({ cx, cy, w, h }: Bed, plots: () => Record<string, Plot>, walker: { x: number; y: number }): Thing[] =>
  Array.from({ length: h }, (_, r) => {
    const y = (cy + r + 1) * T - 3;
    const keys = keysOf({ cx, cy: cy + r, w, h: 1 });
    const [canvas, row] = sheet(w * T + 16, 40);
    const [left, top] = [cx * T - 8, y - 34];
    const lean = new Int8Array(w);
    let was = '';
    return {
      y,
      draw(c, t) {
        if (!inView(left, top, w * T + 16, 40)) return;
        const now = plots();
        let looks = '';
        for (let i = 0; i < w; i++) {
          const plot = now[keys[i]];
          if (!plot?.crop) { looks += '-'; continue; }
          const x = (cx + i) * T;
          const close = Math.abs(walker.x - x - 8) < 11 && Math.abs(walker.y - y) < 9;
          lean[i] = close ? (walker.x < x + 8 ? 2 : -2) : Math.sin(t * 1.3 + (cx + i) * 1.9 + cy + r) > 0.7 ? 1 : 0;
          looks += plot.crop + plot.stage + lean[i];
        }
        if (looks !== was) {
          was = looks;
          row.clearRect(0, 0, canvas.width, canvas.height);
          for (let i = 0; i < w; i++) { const plot = now[keys[i]]; if (plot?.crop) drawCrop(row, plot, i * T + 8, 34, lean[i]); }
        }
        c.drawImage(canvas, left, top);
        keys.forEach((at, i) => {
          const plot = now[at];
          if (!plot?.crop) return;
          const x = (cx + i) * T;
          if (plot.gold) {
            c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgb(255 200 60 / ${0.3 + Math.sin(t * 5 + i) * 0.12})`; c.fillRect(x - 1, y - 21, 18, 21); c.restore();
            for (let k = 0; k < 3; k++) { const a = t * 2 + k * 2.1; const [sx, sy] = [x + 8 + Math.round(Math.cos(a) * 10), y - 11 + Math.round(Math.sin(a * 1.3) * 9)]; px(c, '#fff1ab', sx, sy - 2, 1, 5); px(c, '#fff1ab', sx - 2, sy, 5, 1); }
          } else if (plot.stage === 3 && Math.sin(t * 3 + (cx + i) * 2 + cy + r) > 0.86) { px(c, '#fffaf0', x + 13, y - 19, 1, 5); px(c, '#fffaf0', x + 11, y - 17, 5, 1); }
        });
      },
    };
  });
