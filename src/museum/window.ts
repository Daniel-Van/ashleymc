import { kept, px, type Ctx } from './art';
import { LINE, blob } from './critters';
import { CALM, box, inView, sprite, type World } from './kit';
import type { Life } from './life';

export type Kind = 'plain' | 'carved' | 'tall';
export const WIDE: Record<Kind, number> = { plain: 32, carved: 40, tall: 20 };
interface Sky { minute: number; rain?: boolean }

const TIMES: [at: number, top: string, middle: string, low: string, beam: string, strength: number][] = [
  [360, '#8c9fdc', '#f3b3c4', '#ffdcae', '#ffd2b4', 0.3],
  [450, '#83c4e8', '#b9deec', '#fbe8d0', '#fff0c8', 0.34],
  [600, '#7cc5ea', '#a6dcf0', '#d6f0f2', '#fff8dc', 0.36],
  [930, '#7cc5ea', '#a6dcf0', '#d6f0f2', '#fff8dc', 0.36],
  [1020, '#8bbfdf', '#f4dbab', '#fac97f', '#ffdc8c', 0.42],
  [1080, '#8b8fce', '#f5a988', '#fcc26c', '#ffb870', 0.4],
  [1110, '#6a69b4', '#ea878d', '#fab272', '#ff9f70', 0.26],
  [1170, '#3b4387', '#7762a5', '#cb829e', '#b9a2e2', 0.1],
  [1230, '#222a5c', '#2e3976', '#46529a', '#b9c8ff', 0.12],
];
const NIGHT = 1170;

const mix = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
const part = (v: number, from: number, to: number) => Math.max(0, Math.min(1, (v - from) / (to - from)));

function skyAt({ minute, rain }: Sky) {
  const next = Math.max(1, TIMES.findIndex(([at]) => at > minute));
  const [a, b] = minute >= TIMES[TIMES.length - 1][0] ? [TIMES[TIMES.length - 1], TIMES[TIMES.length - 1]] : [TIMES[next - 1], TIMES[next]];
  const k = a === b ? 0 : part(minute, a[0], b[0]);
  const dark = part(minute, 1080, 1200);
  const [top, middle, low] = ([1, 2, 3] as const).map((i) => { const color = mix(a[i], b[i], k); return rain ? mix(color, dark > 0.5 ? '#39436c' : '#a3b4c8', 0.75) : color; });
  return { top, middle, low, dark, beam: mix(a[4], b[4], k), strength: (a[5] + (b[5] - a[5]) * k) * (rain ? 0.25 : 1) };
}

function view(c: Ctx, x: number, y: number, w: number, h: number, sky: Sky, blink: boolean) {
  const { minute, rain } = sky;
  const { top, middle, low, dark } = skyAt(sky);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let v = 0; v < h; v += 3) { const k = v / h; px(c, k < 0.5 ? mix(top, middle, k * 2) : mix(middle, low, k * 2 - 1), x, y + v, w, 3); }
  if (minute > NIGHT - 30 && !rain) for (let i = 0; i < 9; i++) if (i % 3 || !blink) px(c, i % 2 ? '#fff6cf' : '#c7d0ff', x + 2 + ((i * 11) % (w - 3)), y + 2 + ((i * 7) % Math.round(h * 0.55)));
  const across = minute < NIGHT ? part(minute, 340, 1130) : part(minute, NIGHT, 1620);
  const [sx, sy] = [x + 3 + Math.round(across ** 1.6 * (w - 6)), y + Math.round(h * 0.6 - Math.sin(across * Math.PI) * h * 0.4)];
  if (!rain && minute < NIGHT) { const sun = mix('#fff3b8', '#ff8f5e', part(minute, 960, 1100)); blob(c, sx, sy, 4, 4, mix(sun, middle, 0.55)); blob(c, sx, sy, 3, 3, sun); }
  else if (!rain) { blob(c, sx, sy, 4, 4, '#fff6d6'); blob(c, sx + 2, sy - 1, 3, 3, mix(top, middle, 0.6)); }
  const cloud = mix(mix('#ffffff', middle, 0.12), '#59649f', dark * 0.8);
  for (const [from, cy] of [[0, 0.26], [19, 0.44]]) { const at = x - 9 + ((Math.floor(minute / 10) + from) % (w + 12)); px(c, cloud, at, y + Math.round(h * cy), 9, 2); px(c, cloud, at + 2, y + Math.round(h * cy) - 2, 5, 2); }
  const glow = mix(low, '#2a3a66', dark);
  const [far, near, tuft] = [['#a8d3a0', 0.5], ['#88c389', 0.22], ['#6fae78', 0.18]].map(([green, haze]) => mix(mix(String(green), glow, Number(haze)), '#26365e', dark * 0.72));
  blob(c, x + Math.round(w * 0.2), y + h, Math.round(w * 0.55), Math.round(h * 0.24), far);
  const palm = x + Math.round(w * 0.78);
  px(c, mix('#9a7a6c', '#2c3558', dark * 0.8), palm, y + h - 12, 1, 9); blob(c, palm, y + h - 13, 3, 2, tuft); px(c, near, palm - 1, y + h - 15, 2, 1);
  px(c, near, x, y + h - 4, w, 4); for (let v = 1; v < w; v += 5) px(c, tuft, x + v, y + h - 3, 3, 1);
  c.restore();
}

const [WOOD, PALE, DEEP] = ['#b5714f', '#d1946c', '#8a5039'];
const lattice = (c: Ctx, x: number, y: number, w: number, h: number) => {
  px(c, WOOD, x, y, w, h);
  for (let v = 0; v < w; v++) { const d = Math.abs(((v + 3) % 6) - 3); px(c, PALE, x + v, y + Math.round(((h - 1) / 3) * d)); px(c, PALE, x + v, y + h - 1 - Math.round(((h - 1) / 3) * d)); }
  px(c, DEEP, x, y + h, w, 1);
};
const rail = (c: Ctx, x: number, y: number, w: number, h: number) => { for (let v = 1; v < w - 1; v += 4) { px(c, DEEP, x + v, y, 2, h); px(c, PALE, x + v, y, 1, h); px(c, WOOD, x + v - 1, y + Math.floor(h / 2), 4, 2); } px(c, PALE, x, y - 1, w, 1); };

const FRAMES: Record<Kind, (c: Ctx, x: number, look: (x: number, y: number, w: number, h: number) => void) => void> = {
  plain(c, x, look) {
    px(c, LINE, x - 1, 0, 34, 42); px(c, '#f6dea9', x, 1, 32, 40);
    look(x + 3, 4, 26, 34);
    px(c, '#f6dea9', x + 15, 1, 2, 40); px(c, '#f6dea9', x, 20, 32, 2);
    px(c, LINE, x - 3, 39, 38, 5); px(c, '#f6dea9', x - 2, 40, 36, 2); px(c, '#d6b898', x - 2, 42, 36, 1);
  },
  carved(c, x, look) {
    box(c, x + 5, 0, 30, 44, WOOD);
    look(x + 8, 11, 24, 29);
    lattice(c, x + 7, 3, 26, 7); px(c, PALE, x + 6, 1, 28, 1);
    px(c, WOOD, x + 19, 11, 2, 29); px(c, PALE, x + 19, 11, 1, 29); rail(c, x + 8, 33, 24, 7);
    for (const side of [x, x + 32]) { box(c, side, 9, 8, 33, '#5f9a83'); for (let v = 12; v < 39; v += 3) { px(c, '#86bfa3', side + 2, v, 4, 1); px(c, '#47806b', side + 2, v + 1, 4, 1); } }
    box(c, x + 3, 41, 34, 5, PALE);
  },
  tall(c, x, look) {
    box(c, x + 1, 0, 18, 44, WOOD);
    look(x + 4, 11, 12, 29);
    lattice(c, x + 4, 3, 12, 7); px(c, PALE, x + 2, 1, 16, 1); rail(c, x + 4, 33, 12, 7);
    box(c, x, 41, 20, 5, PALE);
  },
};

const [SPILL, REACH] = [18, 40];
const seen = kept<HTMLCanvasElement>(40);
export function addWindow(world: World, life: Life, x: number, y: number, floor: number, kind: Kind = 'plain', weather: () => Sky = () => life.s) {
  const wide = WIDE[kind];
  const drop = floor - y;
  world.under.push((out, t) => {
    if (!inView(x - SPILL, y - 1, wide + SPILL * 2, drop + REACH + 1)) return;
    const { minute: now, rain } = weather();
    const minute = Math.floor(now / 10) * 10;
    const blink = minute >= NIGHT && !CALM.matches && t % 3 < 1.5;
    out.drawImage(seen(`${kind} ${minute} ${rain} ${drop} ${blink}`, () => sprite(wide + SPILL * 2, drop + REACH + 1, (c) => {
      const sky = { minute, rain };
      FRAMES[kind](c, SPILL, (...rect) => view(c, ...rect, sky, blink));
      const { beam, strength } = skyAt(sky);
      const lean = (0.5 - (minute < NIGHT ? part(minute, 340, 1130) : 0.3)) * 0.75;
      const pane = kind === 'tall' ? [[4, 12]] : kind === 'plain' ? [[3, 12], [17, 12]] : [[8, 11], [21, 11]];
      c.fillStyle = beam;
      for (let v = 0; v < REACH; v += 2) { c.globalAlpha = strength * (1 - v / REACH) ** 0.8; for (const [from, w] of pane) c.fillRect(SPILL + from + Math.round(lean * v), drop + 1 + v, w, 2); }
      c.globalAlpha = 1;
    })), x - SPILL, y - 1);
  });
}

const panes = kept<HTMLCanvasElement>(12);
export function housePane(life: Life, round: boolean) {
  const minute = Math.floor(life.s.minute / 10) * 10;
  return panes(`${round} ${minute}`, () => {
    const { top, middle, low } = skyAt({ minute });
    const lit = part(minute, 1050, 1130);
    const glass = (k: number) => mix(k < 0.5 ? mix(top, middle, k * 2) : mix(middle, low, k * 2 - 1), k < 0.3 ? '#fbe7ad' : '#f2d285', lit);
    const gleam = `rgb(255 255 255 / ${0.55 * (1 - lit)})`;
    if (round) return sprite(19, 19, (c) => {
      blob(c, 9, 9, 9, 9, glass(0.7)); blob(c, 9, 7, 7, 6, glass(0.25));
      for (let v = 0; v < 8; v++) px(c, gleam, 10 - v, 3 + v, 3, 1);
      px(c, '#fffaf0', 0, 9, 19, 1); px(c, '#fffaf0', 9, 0, 1, 19); if (lit) px(c, `rgb(251 231 173 / ${lit})`, 3, 3, 4, 4);
    });
    return sprite(35, 33, (c) => {
      for (let v = 0; v < 28; v += 4) px(c, glass(v / 28), 4, v, 27, 4);
      for (let v = 0; v < 20; v++) { px(c, gleam, 20 - Math.floor(v / 2), 5 + v, 4, 1); px(c, gleam, 26 - Math.floor(v / 2), 5 + v, 1, 1); }
      px(c, '#fffaf0', 17, 0, 1, 29); px(c, '#fffaf0', 3, 13, 29, 1);
      for (let i = 0; i < 7; i++) { px(c, '#f9c8d1', 4, i, 9 - i, 1); px(c, '#f9c8d1', 22 + i, i, 9 - i, 1); }
      for (let i = 0; i < 9; i++) { px(c, '#6fae6b', i * 4, 28, 3, 5); px(c, ['#f2849e', '#fff4d0', '#efd069'][i % 3], i * 4, 25 + (i % 2) * 2, 3, 3); }
    });
  });
}
