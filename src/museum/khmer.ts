import { fillWhere, px, type Ctx } from './art';
import { LINE, blob } from './critters';
import { icon } from './items';
import { box, face, shadow, sprite, type Thing, type World } from './kit';
import type { Life } from './life';
import { PALM_TRAY, drawSilk } from './lotus';
import { WIDE, addWindow, type Kind } from './window';

export function drawMat(c: Ctx, x: number, y: number, w: number, h: number, color = '#c9566f') {
  px(c, '#8f6a45', x - 1, y, w + 2, h); px(c, '#ecd49c', x, y + 1, w, h - 2);
  for (let v = 0; v < h - 2; v += 2) for (let k = (v % 4) * 2; k < w; k += 8) px(c, '#dcbd80', x + k, y + 1 + v, Math.min(4, w - k), 1);
  for (const k of [4, w - 10]) { px(c, color, x + k, y + 1, 6, h - 2); px(c, '#f3dfae', x + k + 2, y + 1, 2, h - 2); for (let v = 3; v < h - 4; v += 6) px(c, '#5f9a83', x + k + 2, y + v, 2, 3); }
  for (const v of [3, h - 5]) px(c, color, x + 14, y + v, w - 28, 2);
}

const leaf = (c: Ctx, x: number, y: number, angle: number, long: number, wide: number, droop: number, tone: string, light: string) => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const inside = (grow: number) => (px0: number, py0: number) => {
    const u = (px0 - x) * cos + (py0 - y) * sin;
    const v = -(px0 - x) * sin + (py0 - y) * cos - droop * (u / long) ** 2;
    return u > -grow && u < long + grow && Math.abs(v) < wide * Math.sin(Math.PI * Math.min(1, Math.max(0, u / long)) ** 0.8) + grow;
  };
  const area: [number, number, number, number] = [0, 0, c.canvas.width, c.canvas.height];
  fillWhere(c, '#3f6e50', area, inside(1)); fillWhere(c, tone, area, inside(0));
  for (let u = 2; u < long - 2; u++) { const v = droop * (u / long) ** 2; const [at, down] = [x + u * cos - v * sin, y + u * sin + v * cos]; px(c, light, at, down); if (u % 5 === 0) for (let k = 2; k < wide * 0.7; k++) px(c, light, at - k * sin * 0.9 - k * cos * 0.4, down + k * cos * 0.9 - k * sin * 0.4); }
};

export const BANANA = sprite(64, 78, (c) => {
  for (let i = 0; i < 26; i++) { px(c, LINE, 27, 36 + i, 9, 1); px(c, i % 7 === 6 ? '#8fb072' : '#b4cf8c', 28, 36 + i, 7, 1); px(c, '#d2e3a8', 29, 36 + i, 2, 1); }
  leaf(c, 32, 38, -2.75, 28, 6, -13, '#5f9a63', '#8fc488'); leaf(c, 32, 38, -0.4, 28, 6, 13, '#5f9a63', '#8fc488');
  leaf(c, 31, 38, -2.15, 33, 7, -9, '#74ad74', '#b1dc9d'); leaf(c, 33, 38, -0.98, 33, 7, 9, '#74ad74', '#b1dc9d');
  leaf(c, 32, 38, -1.6, 34, 6, 2, '#86bc7c', '#c4e6a8');
  px(c, LINE, 21, 58, 22, 20); px(c, LINE, 19, 57, 26, 6); px(c, '#b5714f', 22, 60, 20, 17); px(c, '#cf8f68', 20, 58, 24, 4); px(c, '#99583d', 38, 63, 4, 14);
  face(c, 32, 67);
});

export const WATER_JAR = sprite(34, 40, (c) => {
  blob(c, 17, 24, 16, 14, LINE); blob(c, 17, 24, 15, 13, '#99583d'); blob(c, 15, 22, 12, 10, '#b5714f'); blob(c, 11, 19, 5, 5, '#cf8f68');
  px(c, LINE, 9, 36, 17, 4); px(c, '#99583d', 10, 36, 15, 3);
  for (let x = 5; x < 29; x += 4) { px(c, '#efc99a', x, 22, 2, 1); px(c, '#efc99a', x + 2, 21, 2, 1); }
  blob(c, 17, 11, 12, 4, LINE); blob(c, 17, 11, 11, 3, '#cf8f68'); blob(c, 17, 11, 9, 2, '#7cb9c7'); px(c, '#c5e8ea', 11, 11, 6, 1);
  for (let i = 0; i < 12; i++) { px(c, LINE, 21 + i, 9 - i * 0.7, 2, 3); px(c, '#c48f63', 21 + i, 10 - i * 0.7, 2, 1); }
  blob(c, 20, 11, 4, 2, LINE); blob(c, 20, 10, 3, 1, '#8a5548');
});

const cane = (c: Ctx, x: number, y: number, w: number, h: number) => { for (let v = 0; v < h; v++) for (let k = 0; k < w; k++) { const t = (k + v) % 6 === 0 || (k - v + 60) % 6 === 0; if (t) px(c, '#b57a48', x + k, y + v); } };
export const RATTAN = sprite(44, 46, (c) => {
  for (const x of [6, 34]) { px(c, LINE, x, 34, 5, 12); px(c, '#d9a566', x + 1, 34, 3, 11); }
  blob(c, 22, 18, 20, 18, LINE); blob(c, 22, 18, 19, 17, '#d9a566'); blob(c, 22, 19, 15, 14, '#f0cf94');
  c.save(); c.globalCompositeOperation = 'source-atop'; cane(c, 8, 6, 28, 24); c.restore();
  px(c, LINE, 3, 25, 38, 15); px(c, '#d9a566', 4, 26, 36, 13); cane(c, 5, 33, 34, 6); px(c, '#f0cf94', 4, 26, 36, 1);
  box(c, 8, 23, 28, 11, '#e58ca2'); px(c, '#f6b3c0', 10, 24, 24, 3); px(c, '#c9566f', 9, 32, 26, 1);
  for (const x of [0, 36]) { box(c, x, 19, 8, 18, '#d9a566'); px(c, '#f0cf94', x + 2, 20, 4, 2); }
});

const SAG = (k: number, deep: number) => Math.round(4 * deep * k * (1 - k));
const cloth = (from: number, to: number) => sprite(104, 50, (c) => {
  for (let x = 0; x < 104; x++) {
    const k = x / 103;
    const [top, foot] = [6 + SAG(k, from), 8 + SAG(k, to)];
    px(c, LINE, x, top - 1, 1, foot - top + 2);
    for (let y = top; y < foot; y++) { const checks = Number(x % 8 < 4) + Number((y - top) % 8 < 4); px(c, ['#fff4ee', '#f09aa9', '#d23f5b'][checks], x, y); }
    if (foot - top > 5) px(c, '#b5304c', x, top + 1);
  }
});
const [SLING, LIP] = [cloth(14, 34), cloth(25, 36)];
export function hammock(x: number, y: number): Thing[] {
  return [{
    y, draw(c) {
      shadow(c, x - 40, y, 80);
      for (const side of [-1, 1]) {
        const post = x + side * 63;
        shadow(c, post - 7, y, 14); box(c, post - 3, y - 54, 7, 55, '#a8643f'); px(c, '#cf8f68', post - 2, y - 53, 2, 52); box(c, post - 5, y - 57, 11, 5, '#d9a566'); box(c, post - 6, y - 4, 13, 5, '#8a5039');
        for (let i = 0; i < 10; i++) px(c, '#fbeecb', post - side * (3 + i), y - 47 + Math.floor(i / 2), 1, 2);
        px(c, '#fbeecb', post - 4, y - 48, 9, 2);
      }
      c.drawImage(SLING, x - 52, y - 50);
    },
  }, { y: y + 2, draw: (c) => c.drawImage(LIP, x - 52, y - 50) }];
}

const cushion = (c: Ctx, y: number, color: string, light: string) => {
  box(c, 0, y, 30, 12, color); px(c, light, 2, y + 1, 26, 3); px(c, '#dcab42', 1, y + 6, 28, 1);
  for (let v = 3; v < 28; v += 5) px(c, '#fff4d8', v, y + 8, 2, 1);
};
export const CUSHIONS = sprite(30, 22, (c) => { cushion(c, 10, '#5f9a83', '#86bfa3'); cushion(c, 0, '#c9566f', '#e58ca2'); });

export const LOW_LAMP = sprite(24, 34, (c) => {
  for (const x of [4, 16]) { px(c, LINE, x, 27, 4, 7); px(c, '#99583d', x + 1, 27, 2, 6); }
  box(c, 0, 23, 24, 6, '#c48f63'); px(c, '#dba878', 1, 24, 22, 1);
  blob(c, 12, 12, 9, 11, LINE); blob(c, 12, 12, 8, 10, '#ffdf94'); blob(c, 11, 11, 5, 7, '#fff3c4');
  for (const y of [6, 10, 14, 18]) px(c, '#e9b765', 5, y, 15, 1); px(c, LINE, 9, 0, 7, 3); px(c, '#c48f63', 10, 1, 5, 1); px(c, LINE, 8, 21, 9, 3); px(c, '#c48f63', 9, 21, 7, 2);
});

export const RONEAT = sprite(62, 32, (c) => {
  px(c, LINE, 24, 24, 14, 8); px(c, '#8a5039', 25, 24, 12, 7); box(c, 18, 28, 26, 4, '#b5714f');
  for (let x = 0; x < 62; x++) { const lift = Math.round(((x - 30.5) / 30.5) ** 2 * 11); px(c, LINE, x, 13 - lift, 1, 15 - Math.round(lift * 0.35)); if (x && x < 61) { px(c, '#a8643f', x, 14 - lift, 1, 12 - Math.round(lift * 0.35)); px(c, '#dcab42', x, 23 - Math.round(lift * 1.3), 1, 1); } }
  for (let i = 0; i < 13; i++) { const x = 3 + i * 4.4; const lift = Math.round(((x + 1 - 30.5) / 30.5) ** 2 * 11); px(c, LINE, x - 1, 10 - lift + 1, 5, 9); px(c, i % 2 ? '#f0cf94' : '#e3b574', x, 11 - lift + 1, 3, 7); px(c, '#fff0cf', x, 11 - lift + 1, 3, 1); }
});

export const REMORK = sprite(48, 28, (c) => {
  box(c, 0, 4, 28, 4, '#c9566f'); px(c, '#f2849e', 1, 5, 26, 1); for (let x = 1; x < 27; x += 4) px(c, '#efd069', x, 8, 2, 2);
  for (const x of [2, 24]) px(c, LINE, x, 8, 2, 10); box(c, 0, 16, 29, 7, '#5f9a83'); px(c, '#86bfa3', 1, 17, 27, 1); box(c, 8, 12, 12, 6, '#efd069');
  px(c, LINE, 28, 19, 8, 2); box(c, 32, 13, 13, 7, '#8d9cd6'); px(c, LINE, 41, 8, 2, 7); px(c, LINE, 38, 8, 5, 2); px(c, '#fff1ab', 44, 14, 2, 3);
  for (const x of [8, 21, 34, 43]) { blob(c, x, 23, 4, 4, LINE); blob(c, x, 23, 2, 2, '#fbeecb'); }
});

export const CAKES = sprite(36, 19, (c) => {
  blob(c, 18, 12, 17, 6, LINE); blob(c, 18, 11, 16, 5, '#d9a566'); blob(c, 18, 11, 13, 3, '#f0cf94');
  c.drawImage(icon('numansom'), 0, 0, 17, 17, 3, 0, 15, 15); c.drawImage(icon('numansom'), 0, 0, 17, 17, 17, 1, 15, 15);
});

export type Hung = 'silk' | 'plum' | 'kite' | 'tray';
const banner = (main: string) => sprite(20, 48, (c) => { px(c, LINE, 0, 2, 20, 4); px(c, '#c48f63', 1, 3, 18, 2); drawSilk(c, 2, 5, 16, 38, main); for (let x = 3; x < 17; x += 3) px(c, '#dcab42', x, 43, 1, 4); px(c, LINE, 9, 0, 2, 2); });
const KITE = sprite(34, 48, (c) => {
  const wing = (y: number, half: number, tall: number, color: string, light: string) => { for (let x = -half; x <= half; x++) { const h = Math.max(1, Math.round(tall * Math.sqrt(1 - (x / (half + 1)) ** 2))); px(c, LINE, 17 + x, y - Math.round(h * 0.6) - 1, 1, h + 2); if (Math.abs(x) < half) { px(c, color, 17 + x, y - Math.round(h * 0.6), 1, h); px(c, light, 17 + x, y - Math.round(h * 0.6), 1, 1); } } };
  wing(13, 16, 14, '#e58ca2', '#f9c3cd'); wing(27, 9, 9, '#efc04a', '#fff1ab');
  px(c, LINE, 16, 2, 3, 31); px(c, '#dba878', 17, 3, 1, 29); for (const x of [8, 24]) { blob(c, x + 1, 12, 2, 2, '#8c2f50'); px(c, '#fff4d8', x + 1, 12); }
  for (const [x, long] of [[12, 13], [17, 15], [22, 13]]) for (let i = 0; i < long; i++) px(c, i % 4 < 2 ? '#c9566f' : '#fbeecb', x + Math.round(Math.sin(i / 2.4)), 31 + i, 2, 1);
});
const HUNG: Record<Hung, HTMLCanvasElement> = { silk: banner('#8c2f50'), plum: banner('#7a4a8c'), kite: KITE, tray: PALM_TRAY };

// `taken` holds the left and right edge of every painting on this wall, from left to right.
export function dressWall(world: World, ctx: Ctx, life: Life, hung: Hung[], x: number, top: number, end: number, taken: [number, number][]) {
  const spare = [...hung];
  let from = 0;
  [...taken, [end, end]].forEach(([to, next], i) => {
    const last = i === taken.length;
    const start = from + (i ? 12 : 8);
    const room = to - (last ? 8 : 12) - start;
    from = next;
    const kind: Kind | null = room >= WIDE.carved ? 'carved' : room >= WIDE.tall ? 'tall' : null;
    if (!kind) return;
    const extra = spare[0] && room >= WIDE[kind] + HUNG[spare[0]].width + 9 ? HUNG[spare.shift()!] : null;
    const gap = (room - WIDE[kind] - (extra?.width ?? 0)) / (extra ? 3 : 2);
    const first = Math.round(x + start + gap);
    const at = extra && !last ? Math.round(first + extra.width + gap) : first;
    addWindow(world, life, at, top + 14, top + 80, kind);
    if (extra) ctx.drawImage(extra, last ? Math.round(at + WIDE[kind] + gap) : first, top + 13 + Math.round((48 - extra.height) / 2));
  });
}

