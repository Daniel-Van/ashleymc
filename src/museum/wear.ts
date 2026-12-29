import { px, tinyText, type Ctx, type Dir } from './art';
import { LINE, blob, blobs } from './critters';
import type { Emote } from './wire';

type Paint = (c: Ctx, x: number, y: number) => void;

const bow = (main: string, light: string): Paint => (c, x, y) => {
  for (const side of [-1, 1]) { px(c, LINE, x + (side < 0 ? -6 : 1), y - 3, 6, 7); px(c, main, x + (side < 0 ? -5 : 2), y - 2, 4, 5); px(c, light, x + (side < 0 ? -5 : 4), y - 2, 2, 1); }
  px(c, LINE, x - 2, y - 2, 4, 5); px(c, light, x - 1, y - 1, 2, 3);
};
const star = (color: string): Paint => (c, x, y) => { px(c, color, x - 1, y - 2, 3, 5); px(c, color, x - 2, y - 1, 5, 3); px(c, '#fffaf0', x, y - 1); };

const HATS: Record<string, Paint> = {
  crown(c, x, y) {
    px(c, LINE, x - 7, y - 6, 15, 8); px(c, '#f0c44f', x - 6, y - 2, 13, 3); px(c, '#fbe59a', x - 6, y - 2, 13, 1);
    for (const dx of [-6, -1, 4]) { px(c, '#f0c44f', x + dx, y - 5, 3, 3); px(c, '#fbe59a', x + dx + 1, y - 5); }
    px(c, '#e8566d', x, y - 1); px(c, '#5b9bd0', x - 4, y - 1); px(c, '#5b9bd0', x + 4, y - 1);
  },
  halo(c, x, y) {
    const top = y - 8;
    px(c, '#e2b63f', x - 6, top - 2, 13, 1); px(c, '#e2b63f', x - 6, top + 2, 13, 1); px(c, '#e2b63f', x - 8, top - 1, 2, 3); px(c, '#e2b63f', x + 7, top - 1, 2, 3);
    px(c, '#fff1ab', x - 6, top - 1, 13, 1); px(c, '#fff1ab', x - 6, top + 1, 13, 1);
  },
  beret(c, x, y) { blobs(c, [[x - 1, y - 1, 9, 3, '#c8405c']]); blob(c, x - 3, y - 2, 4, 1, '#e4748a'); px(c, LINE, x - 1, y - 6, 2, 2); },
  duck(c, x, y) {
    blobs(c, [[x - 1, y - 3, 4, 2, '#ffe27a'], [x + 2, y - 7, 2, 2, '#ffe27a']]);
    px(c, LINE, x + 3, y - 8); px(c, '#ff9f5a', x + 5, y - 7, 3, 2); px(c, '#f0c44f', x - 3, y - 3, 3, 1);
  },
};
// Hats that show what each helper frog does.
const JOB_HATS: Record<string, Paint> = {
  dig(c, x, y) { px(c, LINE, x - 7, y - 1, 15, 4); px(c, LINE, x - 5, y - 6, 11, 6); px(c, '#f7c93f', x - 6, y, 13, 2); px(c, '#f7c93f', x - 4, y - 5, 9, 5); px(c, '#fff1ab', x - 3, y - 4, 2, 4); px(c, '#d39a2c', x, y - 5, 2, 5); },
  water(c, x, y) { px(c, LINE, x - 8, y - 1, 17, 4); px(c, LINE, x - 5, y - 6, 11, 6); px(c, LINE, x - 3, y - 7, 7, 1); px(c, '#5b9bd0', x - 7, y, 15, 2); px(c, '#5b9bd0', x - 4, y - 5, 9, 5); px(c, '#a9d5de', x - 3, y - 5, 2, 5); },
  plant(c, x, y) { px(c, LINE, x - 9, y - 1, 19, 4); px(c, LINE, x - 4, y - 6, 9, 6); px(c, '#e8c47c', x - 8, y, 17, 2); px(c, '#e8c47c', x - 3, y - 5, 7, 5); px(c, '#6fae6b', x - 3, y - 2, 7, 2); px(c, '#f5dc9c', x - 7, y, 5, 1); },
  pick(c, x, y) { px(c, LINE, x - 7, y - 3, 15, 6); px(c, LINE, x + 6, y - 1, 5, 6); px(c, '#e8566d', x - 6, y - 2, 13, 4); px(c, '#e8566d', x + 7, y, 3, 4); for (const dx of [-4, 0, 4]) px(c, '#fffaf4', x + dx, y - 1, 2, 2); },
  sell(c, x, y) { px(c, LINE, x - 8, y, 17, 3); px(c, LINE, x - 5, y - 10, 11, 11); px(c, '#6b5a8e', x - 7, y + 1, 15, 1); px(c, '#6b5a8e', x - 4, y - 9, 9, 9); px(c, '#efc04a', x - 4, y - 3, 9, 2); px(c, '#9d8cc4', x - 3, y - 8, 2, 5); },
};
export const drawJobHat = (ctx: Ctx, job: string, x: number, y: number) => JOB_HATS[job]?.(ctx, x, y);

const cats: Paint = (c, x, y) => {
  for (let i = 0; i < 6; i++) px(c, LINE, x - Math.floor(i / 2) - 1, y - 5 + i, 3 + Math.floor(i / 2) * 2);
  for (let i = 2; i < 6; i++) px(c, '#f1be7d', x - Math.floor(i / 2), y - 5 + i, 1 + Math.floor(i / 2) * 2);
  px(c, '#f28497', x, y - 1, 1, 2);
};
const CLIPS: Record<string, Paint> = {
  ribbon: bow('#e0475f', '#f58c97'),
  bluebow: bow('#6f8fdc', '#b3c6f5'),
  daisy(c, x, y) { blobs(c, [[x, y, 3, 3, '#fffaf4']]); for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) px(c, '#dcd2de', x + dx, y + dy); px(c, '#efc04a', x - 1, y - 1, 3, 3); },
};
const DROPS: Record<string, Paint> = {
  pearls(c, x, y) { px(c, LINE, x - 1, y - 1, 4, 4); px(c, '#fffaf4', x, y, 2, 2); },
  stars(c, x, y) { px(c, LINE, x - 1, y - 2, 4, 6); px(c, '#f7d154', x, y - 1, 2, 4); px(c, '#f7d154', x - 1, y, 4, 2); },
  berries(c, x, y) { px(c, LINE, x - 1, y - 2, 4, 6); px(c, '#6fae6b', x, y - 1, 2, 1); px(c, '#e8566d', x, y, 2, 3); },
  diamonds(c, x, y) { px(c, LINE, x - 1, y - 1, 4, 5); px(c, '#9ff0ff', x, y, 2, 3); px(c, '#ffffff', x, y); },
};
const CHARMS: Record<string, Paint> = {
  frogkey(c, x, y) { px(c, '#efc04a', x, y - 4, 1, 3); px(c, LINE, x - 3, y - 2, 7, 6); px(c, '#93c47d', x - 2, y - 1, 5, 4); px(c, LINE, x - 1, y); px(c, LINE, x + 1, y); },
  starkey(c, x, y) { px(c, '#cdbfca', x, y - 4, 1, 3); px(c, LINE, x - 3, y - 2, 7, 5); star('#f7d154')(c, x, y); },
  berrykey(c, x, y) { px(c, '#efc04a', x, y - 4, 1, 3); px(c, LINE, x - 3, y - 2, 7, 5); px(c, LINE, x - 2, y + 3, 5, 1); px(c, '#6fae6b', x - 2, y - 1, 5, 1); px(c, '#e8566d', x - 2, y, 5, 2); px(c, '#e8566d', x - 1, y + 2, 3, 1); },
};

export const balloon: Paint = (c, x, y) => {
  blobs(c, [[x - 3, y - 2, 3, 3, '#f0607c'], [x + 3, y - 2, 3, 3, '#f0607c'], [x, y + 1, 5, 3, '#f0607c'], [x, y + 4, 2, 2, '#f0607c']]);
  px(c, '#ffc0cc', x - 5, y - 4, 2, 2); px(c, LINE, x - 1, y + 7, 3, 2);
};

function wing(c: Ctx, x: number, y: number, way: 1 | -1, open: number) {
  c.save();
  c.translate(x, y);
  c.scale(way, 1);
  blobs(c, [[3 + open, -5, 4 + open, 5, '#a9b8f2'], [2 + open, 3, 3 + open, 3, '#f3a9c4']]);
  blob(c, 4 + open, -6, 2, 2, '#e2e9ff'); blob(c, 3 + open, 3, 1, 1, '#ffe0ea');
  px(c, '#fff1ab', 5 + open * 2, -8, 2, 2);
  c.restore();
}

export function drawWear(ctx: Ctx, wear: string[], dir: Dir, step: number, cut: number, time: number, layer: 'back' | 'front', flying = false) {
  if (!wear.length) return;
  const side = dir === 'left' || dir === 'right';
  const has = (id: string) => wear.includes(id);
  ctx.save();
  if (dir === 'left') { ctx.translate(1, 0); ctx.scale(-1, 1); }
  ctx.translate(-16, -40 - (step % 2));
  if (has('wings') && cut > 30 && (layer === 'front') === (dir === 'up')) {
    const open = Math.round((Math.sin(time * (flying ? 16 : 3)) + 1) * (flying ? 1.5 : 0.8)) + 1;
    if (side) wing(ctx, 10, 27, -1, open);
    else { wing(ctx, dir === 'up' ? 15 : 11, 27, -1, open); wing(ctx, dir === 'up' ? 18 : 22, 27, 1, open); }
  }
  if (layer === 'back') return ctx.restore();
  const middle = side ? 15 : 16;
  if (has('balloon') && cut > 33) {
    const [hand, sway] = [side ? 14 : dir === 'up' ? 22 : 10, Math.round(Math.sin(time * 1.7) * 2)];
    const top = [hand + (side ? -9 : dir === 'up' ? 7 : -7) + sway, -9 + Math.round(Math.sin(time * 2.3))];
    for (let i = 0; i <= 26; i++) px(ctx, '#fffaf0', hand + ((top[0] - hand) * i) / 26 + Math.sin(i / 5) * 0.8, 31 + ((top[1] + 9 - 31) * i) / 26);
    balloon(ctx, top[0], top[1]);
  }
  for (const id of wear) {
    HATS[id]?.(ctx, middle, 5);
    if (id === 'catears') for (const x of side ? [11, 19] : [9, 23]) cats(ctx, x, 5);
    CLIPS[id]?.(ctx, side ? 11 : dir === 'up' ? 16 : 23, side ? 10 : dir === 'up' ? 16 : 8);
    if (dir !== 'up') {
      if (DROPS[id]) for (const x of side ? [13] : [7, 24]) DROPS[id](ctx, x, 24);
      if (id === 'beads') for (let i = 0; i < (side ? 4 : 7); i++) px(ctx, ['#e8566d', '#f7d154', '#5b9bd0', '#86bc7c'][i % 4], (side ? 15 : 13) + i, i === 0 || i === 6 ? 26 : 27, 1, 2);
      if (id === 'locket') { px(ctx, '#e2b63f', side ? 15 : 13, 26, side ? 4 : 7, 1); px(ctx, LINE, middle - 1, 27, 4, 4); px(ctx, '#e8566d', middle, 28, 2, 2); }
    }
    if (cut < 34) continue;
    if (id === 'bracelet' || id === 'bangle') for (const x of side ? [14] : dir === 'up' ? [21] : [9]) { px(ctx, id === 'bangle' ? '#f0c44f' : '#e8566d', x, 32, 3, 1); px(ctx, id === 'bangle' ? '#fbe59a' : '#8acad2', x, 33, 3, 1); }
    CHARMS[id]?.(ctx, side ? 18 : 20, 33);
  }
  ctx.restore();
}

export function drawFrogWear(ctx: Ctx, wear: string[], x: number, y: number) {
  if (wear.includes('bow')) bow('#f2849e', '#f9b7c1')(ctx, x, y);
  if (wear.includes('frogcrown')) HATS.crown(ctx, x - 1, y + 1);
}

const small = (paint: Paint): Paint => (c) => { c.save(); c.scale(2, 2); paint(c, 4, 4); c.restore(); };
export const GIFT_ICONS: Record<string, Paint> = {
  ...Object.fromEntries(Object.entries(JOB_HATS).map(([id, paint]) => [`frog-${id}`, (c: Ctx) => { blobs(c, [[4, 8, 2, 2, '#93c47d'], [12, 8, 2, 2, '#93c47d'], [8, 12, 6, 3, '#93c47d']]); px(c, LINE, 4, 8, 2, 2); px(c, LINE, 11, 8, 2, 2); px(c, LINE, 6, 12, 5, 1); px(c, '#ee9aa7', 3, 11, 2, 1); px(c, '#ee9aa7', 12, 11, 2, 1); c.save(); c.translate(8, 6); c.scale(0.75, 0.6); paint(c, 0, 0); c.restore(); }])),
  balloon: (c) => { balloon(c, 8, 6); for (let i = 0; i < 4; i++) px(c, LINE, 8 + (i % 2), 14 + i); },
  ribbon: (c) => CLIPS.ribbon(c, 8, 8), bluebow: (c) => CLIPS.bluebow(c, 8, 8), bow: (c) => bow('#f2849e', '#f9b7c1')(c, 8, 8), daisy: small(CLIPS.daisy),
  halo: (c) => HATS.halo(c, 8, 16), crown: (c) => HATS.crown(c, 8, 11), beret: (c) => HATS.beret(c, 9, 10), duck: (c) => HATS.duck(c, 7, 14),
  catears: (c) => { cats(c, 4, 9); cats(c, 12, 9); px(c, LINE, 2, 11, 13, 2); },
  ...Object.fromEntries(Object.entries(DROPS).map(([id, paint]) => [id, (c: Ctx) => { c.save(); c.scale(2, 2); paint(c, 1, 3); paint(c, 5, 3); c.restore(); }])),
  ...Object.fromEntries(Object.entries(CHARMS).map(([id, paint]) => [id, small(paint)])),
  beads(c) { for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const [x, y] = [7 + Math.cos(a) * 6, 7 + Math.sin(a) * 6]; px(c, LINE, x - 1, y - 1, 4, 4); } for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; px(c, ['#e8566d', '#f7d154', '#5b9bd0', '#86bc7c'][i % 4], 7 + Math.cos(a) * 6, 7 + Math.sin(a) * 6, 2, 2); } },
  locket(c) { for (let i = 0; i < 6; i++) { px(c, '#e2b63f', 2 + i, 1 + i, 2, 1); px(c, '#e2b63f', 13 - i, 1 + i, 2, 1); } blobs(c, [[6, 9, 2, 2, '#e8566d'], [10, 9, 2, 2, '#e8566d'], [8, 12, 2, 2, '#e8566d']]); px(c, '#f8b0b4', 5, 8, 2, 1); },
  bracelet(c) { blob(c, 8, 8, 7, 6, LINE); blob(c, 8, 8, 6, 5, '#e8566d'); for (let i = 0; i < 6; i++) px(c, '#8acad2', 3 + i * 2, i % 2 ? 11 : 12, 1, 2); blob(c, 8, 7, 4, 3, LINE); c.clearRect(5, 5, 7, 5); },
  bangle(c) { blob(c, 8, 8, 7, 6, LINE); blob(c, 8, 8, 6, 5, '#f0c44f'); px(c, '#fff1ab', 4, 11, 4, 1); blob(c, 8, 7, 4, 3, LINE); c.clearRect(5, 5, 7, 5); },
  frogcrown: (c) => { c.save(); c.scale(0.7, 0.7); HATS.crown(c, 11, 8); c.restore(); blobs(c, [[5, 11, 1, 1, '#93c47d'], [11, 11, 1, 1, '#93c47d'], [8, 13, 5, 2, '#93c47d']]); },
  goldfrog(c) { blobs(c, [[4, 6, 2, 2, '#f0c44f'], [12, 6, 2, 2, '#f0c44f'], [8, 11, 6, 4, '#f0c44f']]); px(c, '#fbe59a', 5, 9, 4, 2); px(c, LINE, 4, 6, 1, 2); px(c, LINE, 12, 6, 1, 2); px(c, LINE, 7, 12, 3, 1); },
  charm(c) { px(c, LINE, 3, 2, 11, 15); px(c, LINE, 4, 1, 9, 1); px(c, '#b48ad8', 4, 3, 9, 13); px(c, '#d9c2f0', 4, 3, 2, 13); px(c, '#efc04a', 10, 9, 2, 2); star('#fff1ab')(c, 8, 6); },
  wings(c) { wing(c, 7, 9, -1, 1); wing(c, 9, 9, 1, 1); px(c, LINE, 7, 4, 3, 10); },
  stardust(c) { for (const [x, y, color] of [[5, 5, '#f7d154'], [12, 8, '#f3a9c4'], [6, 12, '#a9b8f2']] as const) { px(c, LINE, x - 3, y - 2, 7, 5); px(c, LINE, x - 2, y - 3, 5, 7); star(color)(c, x, y); } },
};

export const EMOTES: Record<Emote, Paint> = {
  hi: (c) => tinyText(c, 'HI', 0, -3, '#b03a66'),
  lol: (c) => tinyText(c, 'LOL', 0, -3, '#b03a66'),
  wow: (c) => { px(c, '#e8566d', -1, -6, 3, 7); px(c, '#e8566d', -1, 2, 3, 3); },
  heart: (c) => { px(c, '#ff7fa3', -3, -4, 3, 3); px(c, '#ff7fa3', 1, -4, 3, 3); px(c, '#ff7fa3', -3, -2, 7, 1); px(c, '#ff7fa3', -2, -1, 5, 1); px(c, '#ff7fa3', -1, 0, 3, 1); px(c, '#ff7fa3', 0, 1); },
  star: (c) => { px(c, '#efb52e', -1, -6, 3, 9); px(c, '#efb52e', -4, -3, 9, 3); px(c, '#efb52e', -2, -4, 5, 5); px(c, '#efb52e', -3, 1, 2, 2); px(c, '#efb52e', 2, 1, 2, 2); px(c, '#fff1ab', -1, -4, 2, 2); },
  flower: (c) => { for (const [x, y] of [[-3, -3], [1, -3], [-3, 0], [1, 0]]) px(c, '#b48ad8', x, y, 3, 3); px(c, '#b48ad8', -1, -5, 3, 9); px(c, '#b48ad8', -4, -2, 9, 3); px(c, '#f7d154', -1, -2, 3, 3); },
  sleepy: (c) => { for (const [x, y, s] of [[-4, -1, 5], [1, -6, 4]]) { px(c, '#5b7fd0', x, y, s); px(c, '#5b7fd0', x, y + s - 1, s); for (let i = 1; i < s - 1; i++) px(c, '#5b7fd0', x + s - 1 - i, y + i); } },
  frog: (c) => { px(c, '#7db266', -4, -5, 3, 3); px(c, '#7db266', 2, -5, 3, 3); px(c, '#7db266', -5, -3, 11, 6); px(c, LINE, -3, -4, 1, 2); px(c, LINE, 3, -4, 1, 2); px(c, LINE, -2, 0, 5, 1); },
};
