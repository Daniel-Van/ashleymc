import { pixelText, px, random, sheet, type Ctx } from './art';
import { LINE, blob, drawCritter, type Kind } from './critters';
import { box, heart, sprite } from './kit';

export const TALL = 240;
export const EDGE = 142;
export const RAIN = ['#f58ba5', '#f5d778', '#9fe0ae', '#86c4ea', '#c39ae0'];
export const FOIL = ['#ff9be8', '#9ad8ff', '#a2ffdf', '#f7ffb0', '#c3abff', '#eef3ff'];
export const FINISH = ['#fbf6ea', '#c3c8cf', '#dcab42', '#d3e9ee', '#a8e3ec', '#c3abff', '#f5b9c8', '#8c3049', '#1b1719'];
export const GUESTS: { x: number; y: number; kind: Kind }[] = [
  { x: 30, y: 12, kind: 'duck' }, { x: -30, y: 12, kind: 'bunny' }, { x: 0, y: 17, kind: 'goldfrog' }, { x: 94, y: 1, kind: 'frog' },
  { x: -94, y: 1, kind: 'duck' }, { x: 126, y: 5, kind: 'bunny' }, { x: -126, y: 3, kind: 'frog' },
];
const LAMP = ['', '', '#ffd27a', '#c9ecff', '#d8f4ff', '', '#ffe6a0', '#ffb7a0', '#ffd98a'];
const LEAF = [['#f2cf72', '#fff0b8', '#c98f2e'], ['#ffffff', '#d3e9ee', '#a9ccd6'], ['#ffffff', '#c9eef5', '#f3c9dc'], ['#f5b9c8', '#c5ecd0', '#bcdcf5'], ['#fff6d8', '#f2cf72', '#ffffff'], ['#f2cf72', '#f3a08c', '#fff0b8'], ['#ffe08a', '#fff6d8', '#f0963c']];
const TURN = Math.PI * 2;

export interface Room { w: number; top: number; bottom: number; art: HTMLCanvasElement }

export function drawRoom(w: number, top: number, bottom: number): Room {
  const [art, c] = sheet(w, bottom - top);
  const m = Math.round(w / 2);
  const rand = random(4);
  c.translate(0, -top);
  px(c, '#f0dca8', 0, top, w, 104 - top);
  for (let x = (m % 14) - 14; x < w; x += 14) px(c, '#ead299', x, top, 5, 104 - top);
  px(c, LINE, 0, 100, w, 1); px(c, '#fff6e2', 0, 101, w, 4); px(c, '#e2cfae', 0, 105, w, 1); px(c, '#f4e6cb', 0, 106, w, 60);
  for (let x = (m % 26) - 13; x < w; x += 26) { px(c, '#dfcaa6', x, 110, 20, 1); px(c, '#dfcaa6', x, 110, 1, 40); px(c, '#fffaf0', x + 20, 110, 1, 40); }
  px(c, LINE, 0, EDGE, w, 1); px(c, '#d99f69', 0, EDGE + 1, w, bottom - EDGE);
  for (let i = 0, y = EDGE + 1; y < bottom; i++) {
    const h = 13 + i * 3;
    px(c, '#c98c57', 0, y + h - 1, w, 1); px(c, '#e3b07c', 0, y, w, 1);
    for (let k = 0; k < 9; k++) px(c, '#cf955f', Math.floor(rand() * w), y + 3 + Math.floor(rand() * (h - 6)), 8 + Math.floor(rand() * 26), 1);
    y += h;
  }
  const shelf = m - 150;
  px(c, LINE, shelf - 26, 62, 60, 5); px(c, '#d9a066', shelf - 25, 63, 58, 3);
  let book = shelf - 22;
  for (const [wide, h, color] of [[7, 24, '#d6566d'], [6, 20, '#7f9fd0'], [8, 26, '#8dbb78'], [5, 21, '#edc25a']] as const) { box(c, book, 62 - h, wide + 2, h, color); px(c, '#fff6e2', book + 2, 62 - h + 5, wide - 2, 2); book += wide + 1; }
  box(c, shelf + 14, 48, 13, 14, '#cfe3df'); px(c, '#f0a9b8', shelf + 15, 54, 11, 7); px(c, '#c48850', shelf + 15, 47, 11, 3);
  const dial = m + 132;
  blob(c, dial, 48, 19, 19, LINE); blob(c, dial, 48, 18, 18, '#d6758c'); blob(c, dial, 48, 14, 14, '#fff6e2');
  for (const [a, b] of [[0, -12], [12, 0], [0, 12], [-12, 0]]) px(c, LINE, dial + a, 48 + b);
  px(c, LINE, dial, 39, 1, 10); px(c, LINE, dial, 48, 7, 1);
  const mug = m - 78;
  box(c, mug, 200, 13, 12, '#e98fa3'); px(c, '#f6b9c5', mug + 1, 201, 3, 10); px(c, '#6b4a3a', mug + 2, 201, 9, 2); px(c, LINE, mug + 13, 203, 3, 1); px(c, LINE, mug + 15, 204, 1, 4); px(c, LINE, mug + 13, 208, 3, 1);
  px(c, LINE, m + 58, 222, 26, 3); px(c, '#edc25a', m + 59, 223, 19, 1); px(c, '#e98fa3', m + 80, 223, 3, 1);
  return { w, top, bottom, art };
}

export function drawView(c: Ctx, m: number, t: number, dark: number, moon: number, windy: boolean) {
  const [x, y, w, h] = [m - 34, 10, 68, 62];
  px(c, LINE, x - 5, y - 5, w + 10, h + 10); px(c, '#fff6e2', x - 4, y - 4, w + 8, h + 8); px(c, LINE, x - 1, y - 1, w + 2, h + 2);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  px(c, '#a9dbe6', x, y, w, h); px(c, '#c3e7ea', x, y + 34, w, 20);
  blob(c, x + 12, y + 60, 16, 12, '#8dbb78'); blob(c, x + 50, y + 63, 24, 14, '#7dae69');
  if (dark > 0.55) px(c, `rgb(30 26 66 / ${Math.min(0.9, (dark - 0.3) * 1.3)})`, x, y, w, h);
  blob(c, m, y + 25, 13, 13, dark > 0.3 ? '#ffedb0' : '#fff3bd'); blob(c, m, y + 25, 11, 11, '#ffd35a');
  if (Math.abs(moon) < 1.3) blob(c, Math.round(m + moon * 26), y + 25, 11, 11, '#251f3f');
  c.restore();
  px(c, LINE, m - 1, y, 3, h); px(c, '#fff6e2', m, y, 1, h); px(c, LINE, x, y + 36, w, 3); px(c, '#fff6e2', x, y + 37, w, 1);
  px(c, LINE, x - 9, y + h + 4, w + 18, 5); px(c, '#fff6e2', x - 8, y + h + 5, w + 16, 3);
  const blow = windy ? Math.round(Math.sin(t * 9) * 3) + 3 : 0;
  for (const side of [-1, 1]) for (let i = 0; i < 16; i++) {
    const v = y - 6 + i * 4;
    const wide = i < 11 ? 17 - Math.round(i * 0.7) : i - 2;
    const push = Math.round((blow * i) / 9);
    const left = side < 0 ? x - 11 + push : x + w + 11 - wide - push;
    px(c, LINE, left - 1, v, wide + 2, 4); px(c, '#e98fa3', left, v, wide, 4);
    for (let k = 2; k < wide; k += 5) px(c, '#d6758c', left + k, v, 1, 4);
    if (i === 11) px(c, '#fff6e2', left, v, wide, 3);
  }
  px(c, LINE, x - 16, y - 8, w + 32, 3); px(c, '#c48850', x - 15, y - 7, w + 30, 1);
}

export function drawRing(c: Ctx, m: number, t: number) {
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TURN;
    const far = 13 + ((i * 7 + Math.floor(t * 4)) % 3);
    px(c, i % 3 ? '#ffe9b0' : '#ffffff', m + Math.round(Math.cos(a) * 12.5), 35 + Math.round(Math.sin(a) * 12.5), 2, 2);
    if (i % 4 === 0) px(c, '#ffcf7a', m + Math.round(Math.cos(a) * far * 1.25), 35 + Math.round(Math.sin(a) * far * 1.25));
  }
}

export interface Rocket { x: number; y: number; born: number; tone: number }
export function drawSky(c: Ctx, { w, top }: Room, m: number, t: number, rockets: Rocket[]) {
  px(c, '#171233', 0, top, w, 170 - top); px(c, '#2a1c4a', 0, 60, w, 40); px(c, '#4a2350', 0, 84, w, 24); px(c, '#7a2f4a', 0, 100, w, 8);
  const rand = random(8);
  for (let i = 0; i < 70; i++) {
    const [x, y] = [Math.floor(rand() * w), top + Math.floor(rand() * (100 - top))];
    if ((i + Math.floor(t * 4)) % 9) px(c, i % 4 ? '#cfd0ef' : '#ffffff', x, y, i % 7 ? 1 : 2, i % 7 ? 1 : 2);
  }
  const cy = 66;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TURN;
    const far = 48 + ((i * 11) % 5) * 5 + Math.sin(t * 5 + i * 2) * 5;
    for (let q = 38; q < far; q += 3) px(c, q < 43 ? '#fff6d0' : q < 50 ? '#ffcf5a' : q < 58 ? '#f0862f' : '#c23f45', m + Math.round((Math.cos(a) * q) / 2) * 2, cy + Math.round((Math.sin(a) * q) / 2) * 2, 3, 3);
  }
  blob(c, m, cy, 39, 39, '#fffbe6'); blob(c, m, cy, 37, 37, '#0b0817');
  for (const { x, y, born, tone } of rockets) {
    const k = (t - born) / 1.3;
    if (k < 0 || k > 1) continue;
    for (let i = 0; i < 26; i++) for (const q of [1, 0.6]) {
      if (k > 0.6 && (i + Math.floor(t * 6)) % 2) continue;
      const a = (i / 26) * TURN;
      const d = 46 * q * (1 - (1 - k) ** 3);
      px(c, i % 3 ? RAIN[(tone + (q < 1 ? 2 : 0)) % 5] : '#ffffff', x + Math.round(Math.cos(a) * d), y + Math.round(Math.sin(a) * d + k * k * 15), 2, 2);
    }
  }
}

function tile(c: Ctx, tier: number, x: number, y: number, grow: number, t: number, now: number) {
  const [w, h] = [32 + grow, 44 + grow];
  const left = Math.round(x - w / 2);
  px(c, LINE, left - 1, y - 1, w + 2, h + 2); px(c, FINISH[tier], left, y, w, h);
  if (tier === 5) for (let v = 0; v < h; v += 2) for (let u = 0; u < w; u += 2) px(c, FOIL[Math.floor((u + v * 0.6 + now * 26) / 6) % 6], left + u, y + v, Math.min(2, w - u), Math.min(2, h - v));
  if (tier === 6) for (let i = 0; i < 5; i++) px(c, RAIN[(i + Math.floor(t * 6)) % 5], left, y + Math.round((h / 5) * i), w, Math.ceil(h / 5));
  if (tier) { px(c, 'rgb(255 255 255 / .55)', left, y, w, 2); px(c, 'rgb(255 255 255 / .4)', left, y, 2, h); px(c, 'rgb(40 10 20 / .25)', left, y + h - 2, w, 2); }
  if (tier === 4) for (let i = 0; i < 4; i++) { px(c, '#ffffff', left + 4 + i * 6, y + 3 + i * 9, 5, 5); px(c, '#7cc6d6', left + 5 + i * 6, y + 9 + i * 7, 4, 3); }
  if (tier === 6) { px(c, '#dcab42', left + 3, y + 3, w - 6, 1); px(c, '#dcab42', left + 3, y + h - 4, w - 6, 1); px(c, '#dcab42', left + 3, y + 3, 1, h - 7); px(c, '#dcab42', left + w - 4, y + 3, 1, h - 7); }
  if (tier > 1) {
    const band = Math.round((now * 111 + x * 1.4) % 130) - 20;
    c.fillStyle = 'rgb(255 255 255 / .5)';
    for (let v = 0; v < h; v++) { const a = Math.max(0, band - Math.floor(v / 2)); const b = Math.min(w, band + 7 - Math.floor(v / 2)); if (b > a) c.fillRect(left + a, y + v, b - a, 1); }
  }
  const mid = y + Math.round(h / 2);
  if (tier === 8) { blob(c, x, mid, 10, 10, '#ffcf7a'); blob(c, x, mid, 9, 9, '#fff3c8'); blob(c, x, mid, 8, 8, '#0c090b'); }
  else { px(c, tier === 7 ? '#fbeecf' : '#fff8ea', x - 9, mid - 7, 18, 15); heart(c, tier === 7 ? '#8c3049' : '#d6566d', x, mid); }
  px(c, LINE, x - 3, y - 7, 6, 10); px(c, '#e3ad72', x - 2, y - 6, 4, 8);
}

export const GAP = 46;
export interface Reel { tiles: number[]; from: number; long: number; to: number; at: number; taken: boolean }
export function drawReel(c: Ctx, w: number, m: number, reel: Reel, t: number, now: number) {
  const k = Math.min(1, (now - reel.from) / reel.long);
  const d = reel.to * (1 - (1 - k) ** 3.6);
  const n = Math.round(d / GAP);
  px(c, LINE, 0, 61, w, 3); px(c, '#fff6e2', 0, 62, w, 1);
  const wide = Math.ceil(m / GAP) + 1;
  for (let i = Math.max(0, n - wide); i < Math.min(reel.tiles.length, n + wide + 1); i++) {
    if (reel.taken && i === n) continue;
    const x = Math.round(m + i * GAP - d);
    const near = Math.max(0, 1 - Math.abs(x - m) / 26);
    if (reel.tiles[i] > 5) {
      const glow = 0.1 + near * 0.3;
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let q = 3; q > 0; q--) { c.fillStyle = reel.tiles[i] === 8 ? `rgb(255 170 60 / ${glow})` : reel.tiles[i] === 7 ? `rgb(255 120 130 / ${glow})` : `rgb(255 236 170 / ${glow})`; c.fillRect(x - 20 - q * 4, 66 - q * 4, 40 + q * 8, 50 + q * 8); }
      c.restore();
    }
    tile(c, reel.tiles[i], x + (k < 0.9 ? 0 : Math.round(Math.sin(t * 5 + i))), 67 + Math.round(near * 2), Math.round(near * 10), t, now);
  }
  return { n, k };
}

export function drawCrate(c: Ctx, x: number, y: number, t: number, since: number, hits: number, open: boolean) {
  const hit = since < 0.34;
  const beat = Math.floor(since * 12);
  const squash = hit ? [3, -3, 1, 0][beat] ?? 0 : 0;
  const lean = hit ? [2, -2, 1, 0][beat] ?? 0 : Math.floor(t * 3) % 9 === 0 ? 1 : 0;
  const [w, h] = [64 + squash, 46 - squash];
  const [left, top] = [Math.round(x - w / 2) + lean, y - h];
  const mid = Math.round(left + w / 2);
  px(c, 'rgb(90 50 40 / .22)', left - 2, y - 3, w + 8, 6);
  if (open) { box(c, left, top, w, h, '#5b3b33'); px(c, '#3c2628', left + 1, top + 1, w - 2, 12); }
  const from = open ? 8 : 0;
  box(c, left, top + from, w, h - from, '#d9a066');
  for (let i = 0; i < 4; i++) { const v = top + from + 1 + i * 11; if (v > y - 4) break; px(c, '#ecbf88', left + 1, v, w - 2, 1); if (v + 10 < y) px(c, '#a87245', left + 1, v + 10, w - 2, 1); }
  for (const slat of [left + 1, left + w - 9]) { px(c, '#c48850', slat, top + from + 1, 8, h - from - 2); px(c, '#8f5f3e', slat + 7, top + from + 1, 1, h - from - 2); }
  px(c, '#fff4d8', mid - 11, top + 17, 22, 16); px(c, '#d8c39d', mid - 11, top + 32, 22, 1); heart(c, '#d6566d', mid, top + 24);
  if (open) return;
  box(c, left - 3, top - 5 - (hit && hits > 1 ? 3 : 0), w + 6, 8, '#e3ad72');
  if (hits > 1) return;
  px(c, '#b5425c', mid - 1, top - 5, 3, 13); blob(c, mid - 5, top - 8, 4, 2, '#d6566d'); blob(c, mid + 5, top - 8, 4, 2, '#d6566d'); px(c, '#b5425c', mid - 1, top - 9, 3, 3);
}

export const [PW, PH, CUT, TEETH] = [84, 126, 17, 14];
const TONES = [['#b8456a', '#8c2f50', '#5f1d38'], ['#5a7cc0', '#304b86', '#1f3160'], ['#4f9c7e', '#2f6852', '#1c463a']];
export function makePack(cover: HTMLCanvasElement | null, tone: number) {
  const [light, main, deep] = TONES[tone % 3];
  return sprite(PW, PH, (c) => {
    px(c, LINE, 0, 0, PW, PH);
    px(c, main, 1, 1, PW - 2, PH - 2);
    for (let y = CUT; y < PH - 10; y++) for (let x = 1; x < PW - 1; x++) { const d = (x + y) % 12; const e = (x - y + 240) % 12; if (!d || !e) px(c, light, x, y); else if ((d === 1 || e === 1) && (x + y) % 2) px(c, deep, x, y); }
    for (const y of [1, PH - 11]) { px(c, '#e8b93f', 1, y, PW - 2, 10); for (let x = 1; x < PW - 1; x += 3) { px(c, '#a8741c', x, y, 1, 10); px(c, '#fff4c0', x + 1, y, 1, 10); } px(c, '#fff9dc', 1, y + (y > 1 ? 0 : 9), PW - 2, 1); }
    for (let x = 1; x < PW; x += 6) { c.clearRect(x, 0, 3, 1); c.clearRect(x, PH - 1, 3, 1); px(c, LINE, x, 1, 3, 1); px(c, LINE, x, PH - 2, 3, 1); }
    for (let x = 2; x < PW - 2; x += 4) px(c, '#fff8e0', x, CUT, 2, 1);
    c.clearRect(0, CUT - 1, 2, 3); px(c, LINE, 2, CUT - 1, 1, 3);
    const mid = PW / 2;
    px(c, LINE, mid - 36, 21, 72, 13); px(c, '#efc04a', mid - 35, 22, 70, 11); px(c, '#fff0a8', mid - 35, 22, 70, 1); px(c, deep, mid - 33, 24, 66, 7);
    pixelText(c, 'ASHLEYMC', mid, 24, '#fff4d8');
    px(c, LINE, 9, 37, PW - 18, 66); px(c, '#efc04a', 10, 38, PW - 20, 64); px(c, '#fff0a8', 10, 38, PW - 20, 1); px(c, '#fff0a8', 10, 38, 1, 64); px(c, '#a8741c', 10, 101, PW - 20, 1); px(c, '#a8741c', PW - 11, 38, 1, 64);
    px(c, LINE, 12, 40, PW - 24, 60); px(c, '#fbf3e0', 13, 41, PW - 26, 58);
    if (cover) c.drawImage(cover, Math.round(mid - cover.width / 2), Math.round(70 - cover.height / 2));
    else heart(c, '#d6566d', mid, 70);
    blob(c, mid, 105, 9, 8, LINE); blob(c, mid, 105, 8, 7, '#efc04a'); blob(c, mid, 105, 6, 5, '#fff4d8'); heart(c, '#d6566d', mid, 105);
    for (let x = 1; x < PW - 1; x++) { const k = x / PW; const lit = k < 0.12 ? 0.3 * (1 - k / 0.12) : k > 0.3 && k < 0.4 ? 0.13 : 0; const shade = k > 0.8 ? ((k - 0.8) / 0.2) * 0.38 : 0; if (lit) px(c, `rgb(255 255 255 / ${lit})`, x, 1, 1, PH - 2); if (shade) px(c, `rgb(30 8 24 / ${shade})`, x, 1, 1, PH - 2); }
  });
}
export const COVER = { w: PW - 28, h: 56 };

const PAD = 44;
let wrap: Ctx | null = null;
// The torn half of the strip curls up behind the finger, silver side showing.
export function drawPack(c: Ctx, foil: HTMLCanvasElement, m: number, top: number, t: number, { tear = 0, open = false, dim = 0, shine = 1 } = {}) {
  const w = (wrap ??= sheet(PW + 12, PH + PAD)[1]);
  const [x, y] = [6, PAD - 4];
  const cut = Math.round(tear * PW);
  w.clearRect(0, 0, w.canvas.width, w.canvas.height);
  w.drawImage(foil, 0, CUT, PW, PH - CUT, x, y + CUT, PW, PH - CUT);
  for (let i = 0; i < cut; i += 3) { const bite = 1 + ((i * 7) % 4); w.clearRect(x + i, y + CUT, 3, bite); px(w, '#fff6dc', x + i, y + CUT + bite, 3, 1); }
  if (!open) {
    if (cut < PW) w.drawImage(foil, cut, 0, PW - cut, CUT, x + cut, y, PW - cut, CUT);
    for (let i = 0; i < cut; i++) {
      const k = (cut - i) / PW;
      const lift = Math.round(k ** 1.35 * 34 + Math.min(3, cut / 6));
      const slim = Math.round(CUT * (1 - k * 0.45));
      px(w, i % 3 ? '#cfd3da' : '#f4f6fa', x + i + Math.round(k * 5), y - lift + slim - 1, 1, 5);
      w.drawImage(foil, i, 0, 1, CUT, x + i + Math.round(k * 5), y - lift, 1, slim);
    }
  }
  w.save(); w.globalCompositeOperation = 'source-atop';
  const band = ((t * 0.5) % 1.9) * 190 - 60;
  for (let v = 0; v < w.canvas.height; v++) {
    const at = band - v * 0.5;
    RAIN.forEach((tone, i) => { w.globalAlpha = 0.24 * shine; w.fillStyle = tone; w.fillRect(Math.round(at - 14 + i * 5), v, 5, 1); });
    w.globalAlpha = 0.5 * shine; w.fillStyle = '#fffbe8'; w.fillRect(Math.round(at + 13), v, 6, 1); w.fillRect(Math.round(at + 22), v, 2, 1);
  }
  w.globalAlpha = 1;
  if (dim) { w.fillStyle = `rgb(40 16 34 / ${dim})`; w.fillRect(0, 0, w.canvas.width, w.canvas.height); }
  w.restore();
  c.drawImage(w.canvas, Math.round(m - PW / 2) - x, Math.round(top) - y);
}
export function drawStrip(c: Ctx, foil: HTMLCanvasElement, m: number, top: number, k: number) {
  c.save(); c.translate(Math.round(m + 30 + k * 120), Math.round(top + 6 - k * 150 + k * k * 210)); c.rotate(-0.5 + k * 7);
  c.drawImage(foil, 0, 0, PW, CUT, -PW / 2, -CUT / 2, PW, CUT);
  c.restore();
}
export function drawLeak(c: Ctx, m: number, top: number, tear: number, t: number, burst: number) {
  const left = Math.round(m - PW / 2);
  const cut = Math.round(tear * PW);
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < cut; i += 2) {
    const far = (10 + tear * 44) * (0.7 + 0.3 * Math.sin(i * 1.7 + t * 5)) * (1 + burst * 2.4);
    const lean = ((i - PW / 2) / PW) * far * 0.9;
    for (let q = 0; q < 5; q++) { c.fillStyle = q < 2 ? `rgb(255 244 200 / ${0.42 - q * 0.08})` : `rgb(255 200 90 / ${0.26 - q * 0.05})`; c.fillRect(Math.round(left + i + (lean * q) / 5), Math.round(top + CUT + 2 - (far * (q + 1)) / 5), 2, Math.ceil(far / 5)); }
  }
  c.restore();
}
export function drawCue(c: Ctx, m: number, top: number, t: number) {
  const k = (t % 1.5) / 1.1;
  if (k > 1) return;
  const x = Math.round(m - PW / 2 + k * PW);
  for (let i = 0; i < 26; i++) { const at = x - i; if (at > m - PW / 2) px(c, `rgb(255 251 224 / ${0.9 * (1 - i / 26)})`, at, top + CUT - 1, 1, 3); }
  px(c, '#ffffff', x - 4, top + CUT, 9, 1); px(c, '#ffffff', x, top + CUT - 4, 1, 9); px(c, '#ffffff', x - 1, top + CUT - 1, 3, 3);
}
export function drawStack(c: Ctx, m: number, top: number, rise: number) {
  for (let i = 2; i >= 0; i--) {
    const [x, y] = [Math.round(m - 31 + (i - 1) * rise * 9), Math.round(top + CUT + 8 - rise * (54 + i * 5))];
    box(c, x, y, 62, 84, '#efc04a'); px(c, '#fff0a8', x + 1, y + 1, 60, 1); px(c, '#742643', x + 4, y + 4, 54, 76); px(c, '#a33a5c', x + 6, y + 6, 50, 72); heart(c, '#efc04a', x + 31, y + 40);
  }
}
export function drawShock(c: Ctx, m: number, y: number, k: number) {
  const r = 10 + (1 - (1 - k) ** 3) * 130;
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgb(255 226 150 / ${0.75 * (1 - k)})`;
  for (let i = 0; i < 90; i++) { const a = (i / 90) * TURN; const s = 2 + Math.round((1 - k) * 4); c.fillRect(Math.round(m + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.62), s, s); }
  c.restore();
}

function beam(c: Ctx, { top, bottom }: Room, tone: string, alpha: number, at: (y: number) => [number, number]) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha; c.fillStyle = tone;
  for (let y = top; y < bottom; y += 2) { const [mid, half] = at(y); c.fillRect(Math.round(mid - half), y, Math.round(half * 2), 2); }
  c.restore();
}
export function drawLight(c: Ctx, room: Room, m: number, tier: number, k: number, now: number, outside: boolean) {
  const down = (y: number) => y - room.top;
  const a = [0, 0, 0.3, 0.34, 0.38, 0.5, 0.42, 0.52, 0.5][tier] * k;
  if (outside) px(c, `rgb(24 12 36 / ${a})`, 0, EDGE, room.w, room.bottom - EDGE);
  else px(c, `rgb(30 14 34 / ${a})`, 0, room.top, room.w, room.bottom - room.top);
  if (tier === 5) RAIN.forEach((tone, i) => beam(c, room, tone, 0.3 * k, (y) => [m + ((i - 2) * 0.36 + Math.sin(now * 0.6) * 0.12) * down(y), 5 + down(y) * 0.13]));
  else if (!outside) for (let i = 0; i < 3; i++) beam(c, room, LAMP[tier], 0.13 * k, (y) => [m, 18 + i * 13 + down(y) * (0.22 + i * 0.1) + Math.sin(now * 1.1 + i) * 3]);
  if (tier > 6) for (const side of [-1, 1]) {
    const [from, to] = [m + side * room.w * 0.5, m - side * Math.sin(now * 0.7) * 60];
    beam(c, room, tier === 8 ? '#ffd98a' : '#ffc4b0', 0.16 * k, (y) => { const q = down(y) / (room.bottom - room.top); return [from + (to - from) * q, 4 + q * 34]; });
  }
}

export function drawCandle(c: Ctx, x: number, t: number) {
  const y = 206;
  px(c, LINE, x - 8, y - 1, 17, 5); px(c, '#e8cf9d', x - 7, y, 15, 3); box(c, x - 3, y - 16, 7, 16, '#fff6e2');
  blob(c, x, y - 21 - ((Math.floor(t * 8) % 3) % 2), 2, 4, '#f0963c'); blob(c, x, y - 20, 1, 2, '#ffe89a');
}
export function drawGloom(c: Ctx, { w, top, bottom }: Room, m: number, dark: number, candle: boolean) {
  const deep = `rgb(${Math.round(255 - dark * 205)} ${Math.round(255 - dark * 212)} ${Math.round(255 - dark * 165)})`;
  const light = c.createRadialGradient(m + 30, 186, 10, m + 30, 186, candle ? 128 : 60);
  light.addColorStop(0, candle ? '#ffd9a0' : deep); light.addColorStop(0.35, candle ? '#dca274' : deep); light.addColorStop(1, deep);
  c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = light; c.fillRect(0, top, w, bottom - top); c.restore();
}

export interface Bit { x: number; y: number; vx: number; vy: number; kind: 'coin' | 'gem' | 'leaf' | 'foil'; spin: number; floor: number; still: boolean }
export function drawBit(c: Ctx, b: Bit, tier: number, t: number, now: number) {
  const [x, y] = [Math.round(b.x), Math.round(b.y)];
  if (b.kind === 'leaf') {
    const f = b.still ? 0 : (Math.floor(now * 7) + b.spin) % 4;
    px(c, LEAF[Math.max(0, tier - 2)][b.spin % 3], x, y, [3, 2, 1, 2][f], [1, 2, 3, 2][f]);
  } else if (b.kind === 'foil') {
    const f = b.still ? 0 : (Math.floor(now * 9) + b.spin) % 4;
    px(c, ['#fff4c0', '#efc04a', '#cfd3da', '#c9566f', '#fffdf4'][b.spin % 5], x, y, [3, 2, 1, 2][f], [1, 2, 3, 2][f]);
  } else if (b.kind === 'gem') {
    const [main, light] = [['#8fdbe8', '#d8f6fa'], ['#f0a3b8', '#fbd9e1'], ['#b79ae0', '#e2d5f5']][b.spin % 3];
    for (let q = 0; q < 9; q++) {
      const half = q < 3 ? 3 + q : 8 - q;
      px(c, LINE, x - half - 1, y - 10 + q, half * 2 + 3, 1);
      if (half && q) { px(c, main, x - half, y - 10 + q, half * 2 + 1, 1); px(c, light, x - half, y - 10 + q, half, 1); }
    }
    px(c, LINE, x - 3, y - 11, 7, 1);
    if ((Math.floor(t * 6) + b.spin) % 5 === 0) { px(c, '#ffffff', x - 3, y - 9, 5, 1); px(c, '#ffffff', x - 1, y - 11, 1, 5); }
  } else if (b.still) { blob(c, x, y - 2, 5, 2, LINE); blob(c, x, y - 3, 4, 1, '#f0bb3f'); px(c, '#fff0a8', x - 2, y - 4, 4, 1); }
  else {
    const w = [4, 3, 1, 3][(Math.floor(t * 12) + b.spin) % 4];
    blob(c, x, y - 4, w + 1, 5, LINE); blob(c, x, y - 4, w, 4, '#f0bb3f'); px(c, '#fff0a8', x - w + 1, y - 6, 1, 4);
    if (w > 2) px(c, '#c98a22', x, y - 6, 1, 5);
  }
}
