import { px, sheet, type Ctx } from './art';
import { LINE, blob } from './critters';
import { CALM, box, sprite } from './kit';

const FLOWER = [
  '........o........',
  '.......oPo.......',
  '...oo.oPLPo.oo...',
  '..oPPooPLPooPPo..',
  '..oPLPPLLLPPLPo..',
  'oo.oPLPLLLPLPo.oo',
  'oPPooPLLLLLPooPPo',
  'oPLPPPLLYLLPPPLPo',
  '.oPLLPPYYYPPLLPo.',
  '..oPPLLLLLLLPPo..',
  '...ooPPPPPPPoo...',
  '.....ooooooo.....',
];
const BUD = ['...o...', '..oPo..', '.oPLPo.', '.oPLPo.', 'oPPLPPo', 'oPPPPPo', '.ooooo.', '...g...', '...g...', '...g...', '...g...'];

const PINK = { o: '#8c3f5c', P: '#f2849e', L: '#ffd3dc', Y: '#f7d154', g: '#5f9a63' };
const WHITE = { o: '#8a6f86', P: '#f9dbe4', L: '#fffaf6', Y: '#f7d154', g: '#5f9a63' };

const grid = (rows: string[], tones: Record<string, string>) => sprite(rows[0].length, rows.length, (c) => rows.forEach((row, y) => [...row].forEach((k, x) => { if (tones[k]) px(c, tones[k], x, y); })));
export const LOTUS = grid(FLOWER, PINK);
export const PALE_LOTUS = grid(FLOWER, WHITE);
const LOTUS_BUD = grid(BUD, PINK);

function pad(c: Ctx, x: number, y: number, r: number) {
  blob(c, x, y, r + 1, Math.round(r / 2) + 1, '#3f7a58'); blob(c, x, y - 1, r, Math.round(r / 2), '#6fae78'); blob(c, x - 2, y - 2, Math.round(r * 0.6), Math.round(r / 4), '#93c98c');
  for (let i = 0; i < r; i++) px(c, '#8acad2', x + i, y - 1 + Math.round(i / 3), 1, 1 + Math.round(i / 5));
}

const PADS = [[-40, -8, 10], [-14, -17, 8], [26, -16, 9], [46, 2, 8], [-26, 16, 10], [-4, 20, 8], [24, 17, 11]] as const;
const BLOOMS = [[-40, -9, 'pink'], [27, -17, 'pale'], [-13, -17, 'bud'], [-27, 15, 'pale'], [25, 16, 'pink'], [47, 2, 'bud']] as const;

export function drawPads(c: Ctx, x: number, y: number) { for (const [dx, dy, r] of PADS) pad(c, x + dx, y + dy, r); }

export function drawLotuses(c: Ctx, x: number, y: number, t: number, front: boolean) {
  BLOOMS.forEach(([dx, dy, kind], i) => {
    if (dy > 10 !== front) return;
    const bob = CALM.matches ? 0 : Math.round(Math.sin(t * 1.3 + i * 1.9) * 0.8);
    const art = kind === 'pink' ? LOTUS : kind === 'pale' ? PALE_LOTUS : LOTUS_BUD;
    c.drawImage(art, x + dx - Math.floor(art.width / 2), y + dy - art.height + 2 + bob);
  });
}

export const LOTUS_JAR = sprite(28, 38, (c) => {
  px(c, '#5f9a63', 9, 11, 1, 8); px(c, '#5f9a63', 19, 10, 1, 9);
  blob(c, 14, 28, 12, 9, LINE); blob(c, 14, 28, 11, 8, '#b5714f'); blob(c, 11, 26, 6, 5, '#cf8f68');
  px(c, LINE, 6, 34, 16, 4); px(c, '#99583d', 7, 34, 14, 3);
  blob(c, 14, 19, 11, 3, LINE); blob(c, 14, 19, 10, 2, '#8acad2');
  for (let x = 4; x < 24; x += 4) { px(c, '#efc99a', x, 29, 2, 1); px(c, '#efc99a', x + 1, 28); }
  blob(c, 7, 19, 5, 2, '#6fae78'); blob(c, 21, 19, 5, 2, '#6fae78');
  c.drawImage(LOTUS, 6, 7); c.drawImage(LOTUS_BUD, 18, 0);
});

const petal = (c: Ctx, x: number, y: number, w: number, h: number, up: boolean, color = '#f6b3c2') => {
  for (let i = 0; i < h; i++) {
    const half = Math.round((w / 2) * Math.sqrt(1 - ((i / h) ** 2)));
    const at = up ? y - i : y + i;
    px(c, '#b0607c', x - half - 1, at, half * 2 + 2); px(c, color, x - half, at, half * 2); px(c, '#ffe1e8', x - half + 1, at, Math.max(1, half - 1));
  }
};

const BOWL = sprite(140, 112, (c) => {
  blob(c, 70, 92, 68, 19, LINE); px(c, LINE, 2, 80, 137, 12); blob(c, 70, 92, 67, 18, '#dcc6d2'); px(c, '#dcc6d2', 3, 80, 135, 12);
  for (let i = -5; i < 6; i++) { const a = (i / 6) * (Math.PI / 2); petal(c, Math.round(70 + Math.sin(a) * 66), Math.round(90 + Math.cos(a) * 17), Math.max(4, Math.round(14 * Math.cos(a))), 13, true); }
  blob(c, 70, 80, 68, 18, LINE); blob(c, 70, 79, 67, 17, '#f8ebf0'); blob(c, 70, 80, 60, 14, '#c5a9bb'); blob(c, 70, 82, 58, 12, '#78b6c5'); blob(c, 70, 83, 56, 11, '#8acad2');
  box(c, 62, 50, 17, 34, '#ecd9e2'); px(c, '#fff7fa', 64, 51, 3, 32); px(c, '#c5a9bb', 75, 51, 3, 32);
  box(c, 57, 78, 27, 7, '#f8ebf0'); box(c, 58, 64, 25, 5, '#efc04a'); px(c, '#fff1ab', 59, 65, 23);
  for (const [dx, w] of [[-26, 13], [26, 13], [-14, 15], [14, 15], [0, 17]]) petal(c, 70 + dx, 45, w, 14 - Math.abs(dx) / 5, false);
  blob(c, 70, 43, 36, 9, LINE); blob(c, 70, 42, 35, 8, '#f8ebf0'); blob(c, 70, 43, 30, 5, '#8acad2');
  box(c, 66, 26, 9, 17, '#ecd9e2');
  blob(c, 70, 25, 9, 4, LINE); blob(c, 70, 24, 8, 3, '#f8ebf0'); blob(c, 70, 24, 5, 1, '#8acad2');
});

export function drawFountain(c: Ctx, x: number, foot: number, t: number) {
  const time = CALM.matches ? 0.4 : t;
  const top = foot - 111;
  c.drawImage(BOWL, x - 70, top);
  for (let i = 0; i < 5; i++) if (Math.sin(time * 1.8 + i * 2.1) > -0.2) px(c, '#d5f0ee', x - 46 + ((i * 37) % 90), top + 79 + ((i * 5) % 11), 8);
  c.drawImage(LOTUS, x - 48, top + 74); c.drawImage(PALE_LOTUS, x + 30, top + 76);
  const fall = (fromX: number, fromY: number, side: number, reach: number, rise: number, drop: number, seed: number) => {
    for (let k = 0; k < 9; k++) {
      const p = (time * 0.9 + k / 9 + seed) % 1;
      px(c, k % 3 ? '#b6e3e2' : '#ffffff', fromX + side * reach * p, fromY - rise * 4 * p * (1 - p) + drop * p * p, 2, 2 + Math.round(p * 4));
    }
  };
  for (const side of [-1, 1]) { fall(x - 1, top + 23, side, 24, 12, 19, 0); fall(x - 1, top + 23, side, 13, 16, 19, 0.05); for (const [from, reach] of [[32, 12], [20, 5]]) fall(x + side * from - 1, top + 45, side, reach, 2, 38, from / 50); }
  for (let i = 0; i < 4; i++) { const p = (time * 0.7 + i / 4) % 1; const sx = x + [-43, 42, -25, 24][i]; px(c, `rgb(255 255 255 / ${1 - p})`, sx - 3 - p * 5, top + 84, 6 + p * 10); }
}

export const SUGAR_PALM = (() => {
  const [canvas, c] = sheet(76, 124);
  for (let y = 40; y < 122; y++) { const w = y > 114 ? 9 + (y - 114) : 7; px(c, LINE, 38 - w / 2 - 1, y, w + 2); px(c, y % 6 ? '#9a7a6c' : '#7a5d55', 38 - w / 2, y, w); px(c, '#b7978a', 38 - w / 2 + 1, y, 2); }
  const fan = (angle: number, reach: number, tone: string, light: string) => {
    const [fx, fy] = [38 + Math.cos(angle) * reach, 34 + Math.sin(angle) * reach * 0.86];
    for (let i = 0; i < reach; i++) px(c, '#4f7f55', 38 + Math.cos(angle) * i, 34 + Math.sin(angle) * i * 0.86, 2, 2);
    for (let k = -5; k <= 5; k++) {
      const a = angle + k * 0.27;
      const long = 14 - Math.abs(k) * 0.7;
      for (let i = 0; i < long; i++) px(c, i > long - 3 ? '#50845f' : k % 2 ? tone : light, fx + Math.cos(a) * i, fy + Math.sin(a) * i, i < long * 0.7 ? 3 : 2, 2);
    }
  };
  for (let i = 0; i < 9; i++) fan(-Math.PI / 2 + (i - 4) * 0.62, 18, '#5f9a63', '#74ad74');
  for (let i = 0; i < 6; i++) fan(-Math.PI / 2 + (i - 2.5) * 0.8, 9, '#74ad74', '#9bca83');
  for (const [x, y] of [[32, 42], [41, 43], [36, 46], [45, 39]]) { blob(c, x, y, 4, 4, LINE); blob(c, x, y, 3, 3, '#5b3a4e'); px(c, '#9a7089', x - 1, y - 2, 2); }
  return canvas;
})();

export function drawKrama(c: Ctx, x: number, y: number, w: number, h: number) {
  for (let k = 0; k < h; k += 4) for (const side of [x - 4, x + w]) px(c, '#d6566d', side, y + k + 1, 4, 1);
  px(c, LINE, x - 1, y - 1, w + 2, h + 2); px(c, '#fff4ee', x, y, w, h);
  c.save(); c.globalAlpha = 0.55; c.fillStyle = '#d23f5b';
  for (let k = 0; k < w; k += 8) c.fillRect(x + k, y, Math.min(4, w - k), h);
  for (let k = 0; k < h; k += 8) c.fillRect(x, y + k, w, Math.min(4, h - k));
  c.restore();
  for (const k of [2, h - 4]) px(c, '#b5304c', x, y + k, w, 2);
}

export function drawSilk(c: Ctx, x: number, y: number, w: number, h: number, main = '#8c2f50') {
  px(c, '#4a1f3a', x, y, w, h); px(c, '#dcab42', x + 1, y + 1, w - 2, h - 2); px(c, main, x + 3, y + 3, w - 6, h - 6);
  c.save(); c.beginPath(); c.rect(x + 4, y + 4, w - 8, h - 8); c.clip();
  const [mx, my] = [x + Math.floor(w / 2), y + Math.floor(h / 2)];
  for (let i = -Math.ceil(w / 32); i <= w / 32; i++) for (let k = -Math.ceil(h / 24); k <= h / 24; k++) {
    const [dx, dy] = [mx + i * 16, my + k * 12];
    for (let v = -5; v <= 5; v++) { const half = 7 - Math.abs(v); px(c, '#dcab42', dx - half, dy + v, 1); px(c, '#dcab42', dx + half, dy + v, 1); }
    px(c, '#f5b9c8', dx - 2, dy, 5); px(c, '#f5b9c8', dx - 1, dy - 1, 3, 3); px(c, '#fff4d8', dx, dy);
    px(c, '#5f9a83', dx + 8, dy + 5, 1, 3); px(c, '#5f9a83', dx + 7, dy + 6, 3);
  }
  c.restore();
}

const TEMPLE = [[10, 0, 2, 3], [9, 2, 4, 5], [4, 2, 2, 2], [3, 4, 4, 3], [16, 2, 2, 2], [15, 4, 4, 3], [2, 6, 18, 2], [0, 8, 22, 2]];
export function drawTemple(c: Ctx, x: number, y: number, color = '#fff', line = LINE) {
  for (const [dx, dy, w, h] of TEMPLE) px(c, line, x + dx - 1, y + dy - 1, w + 2, h + 2);
  for (const [dx, dy, w, h] of TEMPLE) px(c, color, x + dx, y + dy, w, h);
  for (const dx of [4, 10, 16]) px(c, line, x + dx, y + 5, 2, 2);
}
export const TINY_TEMPLE = sprite(24, 12, (c) => { drawTemple(c, 1, 1, '#f6e7c4'); px(c, '#cdb58c', 3, 9, 8); px(c, '#cdb58c', 13, 9, 8); });
export const TEMPLE_PRINT = sprite(34, 30, (c) => {
  box(c, 0, 0, 34, 30, '#c48f63'); px(c, '#eac290', 1, 1, 32); px(c, LINE, 3, 3, 28, 24);
  for (const [y, tone] of [[4, '#f28f8a'], [8, '#f7b48a'], [12, '#fbd79a']] as const) px(c, tone, 4, y, 26, 6);
  blob(c, 26, 7, 2, 2, '#fff1c4'); drawTemple(c, 6, 7, '#7a4560', '#7a4560');
  for (const x of [10, 16, 22]) px(c, '#fbd79a', x, 12, 2, 2);
  px(c, '#8acad2', 4, 18, 26, 8); px(c, '#6f93b4', 7, 19, 20); for (const x of [10, 16, 22]) px(c, '#6f93b4', x, 20, 2, x === 16 ? 5 : 3);
  for (const x of [7, 26]) { px(c, '#6fae78', x - 2, 23, 5); px(c, '#f2849e', x - 1, 22, 2); }
});

export const SILVER_BOWL = sprite(18, 14, (c) => {
  px(c, LINE, 6, 10, 6, 4); px(c, '#b9c4d8', 7, 10, 4, 3); blob(c, 9, 7, 8, 5, LINE); blob(c, 9, 7, 7, 4, '#d5deea'); px(c, LINE, 1, 1, 16, 4); px(c, '#eef3f9', 2, 2, 14, 2);
  for (let x = 3; x < 16; x += 3) { px(c, '#94a2bd', x, 6, 1, 3); px(c, '#ffffff', x + 1, 6); } px(c, '#dcab42', 3, 9, 12);
});

export const PALM_TRAY = sprite(29, 29, (c) => {
  blob(c, 14, 14, 14, 14, LINE); blob(c, 14, 14, 13, 13, '#b57a48'); blob(c, 14, 14, 11, 11, '#eac98a');
  for (let y = 0; y < 29; y++) for (let x = 0; x < 29; x++) {
    const d = Math.hypot(x - 14, y - 14);
    if (d < 10.5 && (Math.floor(x / 2) + Math.floor(y / 2)) % 2) px(c, '#d9b06c', x, y);
    const step = Math.abs(x - 14) + Math.abs(y - 14); if (step === 9 || step === 8 || step === 3) px(c, '#b0673f', x, y);
    if (d > 11.5 && d < 13.4 && (x + y) % 4 === 0) px(c, '#e0ae72', x, y);
  }
});

export function drawGarland(c: Ctx, x: number, y: number, w: number, n: number) {
  const dip = (k: number) => y + Math.round(Math.abs(Math.sin(k * Math.PI * (n - 1))) * 4);
  for (let i = 0; i < w; i++) px(c, '#8d5f45', x + i, dip(i / w));
  for (let i = 0; i < n; i++) { const at = x + Math.round((w * i) / (n - 1)); px(c, '#8d5f45', at, y, 1, 4); c.drawImage(i % 2 ? PALE_LOTUS : LOTUS, at - 8, y + 2); px(c, '#efc04a', at, y + 14, 1, 3); }
}
