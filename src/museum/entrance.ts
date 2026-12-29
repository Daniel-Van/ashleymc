import { pixelText, px, random, sheet, textWidth, type Ctx } from './art';
import { LINE, blob, blobs, drawArtist, drawCritter } from './critters';
import { drawFlag } from './flag';
import { DUSK, irisHeart, reach } from './iris';
import { heart, plant } from './kit';
import { DRESSES, Life } from './life';
import { chime, play } from './sound';

const HALF = 32;
const TALL = 96;
const BULBS = ['#ff9db4', '#ffd76e', '#a5e08c', '#8fd3ff', '#d2aaff', '#ffd76e', '#ff9db4', '#a5e08c', '#8fd3ff'];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
const arch = (dx: number, r = HALF) => Math.round(r - Math.sqrt(Math.max(0, r * r - dx * dx)));

function paintDoor() {
  const [canvas, c] = sheet(HALF * 2, TALL);
  for (let x = 0; x < HALF * 2; x++) {
    const top = arch(x + 0.5 - HALF);
    px(c, '#e2738f', x, top, 1, TALL - top);
    if (x % 8 === 0) px(c, '#d2607e', x, top, 1, TALL - top);
    px(c, '#f39ab0', x, top + 1, 1, 2);
  }
  for (const x of [7, HALF + 4]) {
    px(c, '#c2506f', x, 58, 21, 30); px(c, '#ee8da5', x + 1, 59, 20, 29); px(c, '#d96985', x + 3, 61, 16, 25);
    heart(c, '#f6b3c2', x + 10, 72);
  }
  px(c, '#c2506f', 0, TALL - 4, HALF * 2, 4);
  const big = (grow: number, color: string, dy = 0) => blobs2(c, HALF, 33 + dy, grow, color);
  big(3, LINE); big(2, '#fbe3ea'); big(0, '#ffc95e'); big(-4, '#ffe9a6');
  px(c, '#fbe3ea', 14, 32, 36, 2);
  px(c, LINE, HALF - 1, arch(0), 2, TALL);
  for (const x of [HALF - 7, HALF + 3]) { px(c, LINE, x, 52, 5, 7); px(c, '#efc04a', x + 1, 53, 3, 5); px(c, '#fff1ab', x + 1, 53, 1, 2); }
  return canvas;
}
function blobs2(c: Ctx, x: number, y: number, grow: number, color: string) {
  c.fillStyle = color;
  const size = 14 + grow;
  for (let dy = -size - 4; dy <= size + 4; dy++) for (let dx = -size - 4; dx <= size + 4; dx++) {
    const [u, v] = [dx / size, -dy / size + 0.1];
    if ((u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0) c.fillRect(x + dx, y + dy, 1, 1);
  }
}

function paintFront(w: number, h: number, cx: number, ground: number) {
  const [canvas, c] = sheet(w, h);
  const rand = random(11);
  const eave = Math.max(24, ground - 146);
  const roof = Math.max(0, eave - 44);
  ['#33264f', '#3d2c5a', '#4c3667', '#604274', '#79517f'].forEach((color, i) => px(c, color, 0, Math.floor((roof * i) / 5), w, Math.ceil(roof / 5) + 1));
  for (let i = 0; i < (w * roof) / 500; i++) px(c, i % 3 ? '#cbb6e6' : '#fff1c4', Math.floor(rand() * w), Math.floor(rand() * roof), 1, 1);
  if (roof > 50) { blob(c, cx + w * 0.27, roof * 0.42, 11, 11, '#ffeebc'); blob(c, cx + w * 0.27 - 5, roof * 0.42 - 3, 9, 9, '#3d2c5a'); }
  for (let y = roof; y < eave; y += 9) for (let x = -14 + ((y - roof) % 18 ? 8 : 0); x < w; x += 16) { px(c, '#8f3d60', x, y, 16, 9); px(c, '#b45676', x + 1, y, 14, 7); px(c, '#b45676', x + 3, y + 7, 10, 1); px(c, '#c96f8b', x + 2, y, 9, 1); }
  px(c, LINE, 0, eave, w, 9); px(c, '#f3dfd0', 0, eave + 1, w, 6);
  for (let x = cx % 12 - 12; x < w; x += 12) { px(c, LINE, x, eave + 8, 12, 5); px(c, '#f3dfd0', x + 1, eave + 7, 10, 4); px(c, '#f3dfd0', x + 3, eave + 11, 6, 1); }
  const wall = eave + 13;
  px(c, '#a58abb', 0, wall, w, ground - wall);
  for (let y = wall; y < ground; y += 8) { px(c, '#8e73a6', 0, y, w, 1); px(c, '#b79dca', 0, y + 1, w, 1); }
  c.globalCompositeOperation = 'destination-over'; px(c, '#a58abb', 0, eave, w, 14); c.globalCompositeOperation = 'source-over';
  px(c, '#c9a58c', 0, ground - 7, w, 7); px(c, LINE, 0, ground - 8, w, 1);

  px(c, '#4f7f62', 0, ground, w, h - ground);
  for (let i = 0; i < (w * (h - ground)) / 60; i++) px(c, i % 2 ? '#5d9170' : '#437055', Math.floor(rand() * w), ground + Math.floor(rand() * (h - ground)), 3, 1);
  for (let y = ground + 10; y < h; y += 9) for (let x = cx - 33 + (Math.floor((y - ground) / 9) % 2 ? 0 : 7); x < cx + 30; x += 16) { px(c, '#8d7596', x, y, 14, 7); px(c, '#b9a1be', x, y, 14, 5); px(c, '#cdb8d0', x + 1, y, 10, 1); }

  for (const side of [-1, 1]) {
    const x = Math.round(cx + side * 98);
    px(c, LINE, x - 23, ground - 88, 46, 54); px(c, '#f3dfd0', x - 22, ground - 87, 44, 52); px(c, '#ffc95e', x - 18, ground - 83, 36, 44); px(c, '#ffe39a', x - 18, ground - 83, 36, 22);
    for (const v of [x - 18, x + 11]) { px(c, '#e2738f', v, ground - 83, 7, 26); px(c, '#f39ab0', v + 1, ground - 83, 2, 26); }
    px(c, '#f3dfd0', x - 1, ground - 83, 2, 44); px(c, '#f3dfd0', x - 18, ground - 62, 36, 2);
    if (side > 0) { blobs(c, [[x + 6, ground - 44, 6, 5, '#f1be7d'], [x + 3, ground - 51, 4, 4, '#f1be7d']]); for (const e of [x, x + 5]) px(c, LINE, e, ground - 57, 2, 3); for (const e of [x + 1, x + 5]) px(c, LINE, e, ground - 51, 1, 2); }
    px(c, LINE, x - 26, ground - 38, 52, 9); px(c, '#c96f8b', x - 25, ground - 37, 50, 7);
    blobs(c, [[x - 16, ground - 41, 8, 5, '#6fae6b'], [x - 2, ground - 42, 8, 5, '#7cb67f'], [x + 14, ground - 41, 8, 5, '#6fae6b']]);
    for (const [dx, color] of [[-18, '#f392a4'], [-9, '#ffe27a'], [0, '#f392a4'], [9, '#ffe27a'], [17, '#f392a4']] as const) blob(c, x + dx, ground - 44, 2, 2, color);
    blobs(c, [[x + side * 46, ground - 8, 26, 19, '#4d8a63'], [x + side * 70, ground - 12, 24, 24, '#5a9a6d'], [x + side * 26, ground - 3, 17, 11, '#5a9a6d']]);
    plant(cx + side * 58, ground + 5, side < 0 ? '#8d9cd6' : '#efc04a').draw(c, 0);
    const lx = cx + side * 52;
    px(c, LINE, lx - 1, ground - 82, 2, 5); px(c, LINE, lx - 6, ground - 77, 12, 18); px(c, LINE, lx - 4, ground - 79, 8, 2); px(c, '#ffdf83', lx - 4, ground - 74, 8, 12); px(c, '#fff6d0', lx - 2, ground - 71, 4, 7);
  }
  for (let r = HALF + 9; r > HALF; r--) {
    const color = r > HALF + 8 || r === HALF + 1 ? LINE : r > HALF + 6 ? '#fff4e4' : r > HALF + 2 ? '#f3dfd0' : '#d0b0ae';
    for (let dx = -r; dx < r; dx++) { const top = ground - TALL + HALF - r + arch(dx + 0.5, r); px(c, color, cx + dx, top, 1, ground - top); }
  }
  for (const [dy, r] of [[0, 45], [5, 52]] as const) { px(c, LINE, cx - r - 1, ground + dy, r * 2 + 2, 7); px(c, '#d9c4d6', cx - r, ground + dy, r * 2, 5); px(c, '#b9a1be', cx - r, ground + dy + 4, r * 2, 2); }
  const name = 'ASHLEYMC';
  const nw = textWidth(name) + 18;
  const ny = ground - TALL - 21;
  px(c, LINE, cx - nw / 2 - 1, ny, nw + 2, 17); px(c, '#fff4d8', cx - nw / 2, ny + 1, nw, 15); px(c, '#f5a0b0', cx - nw / 2, ny + 14, nw, 2);
  pixelText(c, name, cx, ny + 5, '#7a1f45');
  c.globalCompositeOperation = 'destination-out';
  for (let dx = -HALF; dx < HALF; dx++) { const top = ground - TALL + arch(dx + 0.5); c.fillRect(cx + dx, top, 1, ground - top); }
  c.globalCompositeOperation = 'source-over';
  return canvas;
}

interface Bit { x: number; y: number; vx: number; vy: number; t: number; color: string; heart: boolean }

export function playEntrance(canvas: HTMLCanvasElement, loaded: () => number, calm: boolean) {
  const ctx = canvas.getContext('2d')!;
  const { s } = new Life(false);
  const dress = DRESSES[s.dress] ?? DRESSES[0];
  const door = paintDoor();
  let front: HTMLCanvasElement;
  let [w, h, cx, ground] = [0, 0, 0, 0];
  const fit = () => {
    const s = Math.max(2, Math.min(6, Math.floor(Math.min(innerWidth / 150, innerHeight / 212))));
    [w, h] = [Math.ceil(innerWidth / s), Math.ceil(innerHeight / s)];
    [canvas.width, canvas.height] = [w, h];
    canvas.style.cssText = `width:${w * s}px;height:${h * s}px`;
    [cx, ground] = [Math.round(w / 2), Math.round(Math.min(h - 38, h * 0.5 + 64))];
    front = paintFront(w, h, cx, ground);
  };
  fit();
  addEventListener('resize', fit);

  let bits: Bit[] = [];
  let rate = 1;
  let t = 0;
  let since = -1;
  let lit = 0;
  let last = performance.now();
  let opened!: () => void;
  let over!: () => void;
  const opening = new Promise<void>((r) => (opened = r));
  const done = new Promise<void>((r) => (over = r));
  const cue = new Set<string>();
  const once = (name: string, at: boolean, act: () => void) => { if (at && !cue.has(name)) { cue.add(name); act(); } };
  const hurry = (e: Event) => {
    if (e instanceof KeyboardEvent && !['Escape', 'Enter', ' '].includes(e.key)) return;
    e.preventDefault();
    rate = 5;
  };
  addEventListener('keydown', hurry);
  canvas.addEventListener('pointerdown', hurry);

  const glow = (x: number, y: number, r: number, color: string, power: number) => {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 3; i > 0; i--) { ctx.globalAlpha = 0.09 * power; blob(ctx, x, y, Math.round((r * i) / 3), Math.round((r * i) / 3), color); }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };

  const draw = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000) * rate;
    last = now;
    t += dt;
    const u = since < 0 ? 0 : t - since;
    const swing = smooth((u - 0.4) / 1.05);
    const angle = swing * 1.42;
    const near = smooth((u - 1.05) / 1.25);
    const clear = smooth((u - 1.25) / 0.7);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = 1 - clear;
    for (const [i, color] of ['#ffe9b0', '#fff1c9', '#fffbe8'].entries()) blob(ctx, cx, ground - 40, 400 - i * 187, 400 - i * 183, color);
    ctx.globalAlpha = 1;

    const zoom = Math.max(w / 52, h / 62) ** near;
    const shift = near ? (zoom - 1) / (Math.max(w / 52, h / 62) - 1) : 0;
    const focus = [cx, ground - 34];
    ctx.translate(focus[0] + (w / 2 - focus[0]) * shift, focus[1] + (h / 2 - focus[1]) * shift);
    ctx.scale(zoom, zoom);
    ctx.translate(-focus[0], -focus[1]);

    const shake = u > 0.02 && u < 0.4 ? Math.round(Math.sin(u * 60)) : 0;
    for (const side of [-1, 1]) {
      const span = Math.max(2, Math.round(HALF * Math.cos(angle)));
      for (let i = 0; i < span; i++) {
        const k = (i + 0.5) / span;
        const shrink = 1 / (1 + k * Math.sin(angle) * 0.5);
        const from = side < 0 ? Math.floor(k * HALF) : HALF * 2 - 1 - Math.floor(k * HALF);
        const x = side < 0 ? cx - HALF + i : cx + HALF - 1 - i;
        const tall = TALL * shrink;
        ctx.drawImage(door, from, 0, 1, TALL, x + shake, ground - 40 - (TALL - 40) * shrink, 1, tall);
        if (angle) { ctx.fillStyle = `rgb(90 30 80 / ${0.35 * Math.sin(angle)})`; ctx.fillRect(x, ground - 40 - (TALL - 40) * shrink + arch(from + 0.5 - HALF) * shrink, 1, tall - arch(from + 0.5 - HALF) * shrink); }
      }
    }
    ctx.drawImage(front, 0, 0);
    drawFlag(ctx, cx - 64, ground + 20, t, -1);
    if (u > 0 && u < 0.6) { ctx.fillStyle = `rgb(255 246 205 / ${clamp(u * 2.6)})`; ctx.fillRect(cx - 1 - Math.round(u * 3), ground - TALL + 1, 2 + Math.round(u * 6), TALL - 1); }

    const ready = Math.min(BULBS.length, Math.floor((t - 0.75) / 0.17), Math.floor(loaded() * BULBS.length + 0.001));
    while (lit < ready) { chime(lit); lit++; }
    const eave = Math.max(24, ground - 146) + 12;
    for (let i = 0; i < BULBS.length; i++) {
      const spread = Math.min(w - 12, 190);
      const x = Math.round(cx - spread / 2 + (spread * (i + 0.5)) / BULBS.length);
      const sag = (n: number) => Math.round(Math.sin((n % 1) * Math.PI) * 7);
      const y = eave + 3 + sag((i + 0.5) / 3);
      const step = spread / BULBS.length;
      for (let v = 0; v < step; v++) px(ctx, LINE, x - step / 2 + v, eave + sag((i + v / step) / 3), 1, 1);
      px(ctx, LINE, x - 1, y - 3, 3, 3);
      blobs(ctx, [[x, y + 3, 2, 3, i < lit ? BULBS[i] : '#6b5a80']]);
      if (i < lit) { px(ctx, '#fffdf0', x - 1, y + 1, 1, 2); glow(x, y + 3, 15 + Math.round(Math.sin(t * 3 + i) * 2), BULBS[i], 1.5); }
    }
    for (const side of [-1, 1]) glow(cx + side * 52, ground - 68, 30 + Math.round(Math.sin(t * 2 + side) * 2), '#ffb84d', 1.2);

    once('open', since < 0 && lit === BULBS.length && t > 2.35, () => { since = t; });
    once('rattle', u > 0, () => play('soft'));
    once('swing', u > 0.4, () => {
      play('grand');
      opened();
      for (let i = 0; i < 80; i++) { const a = Math.random() * Math.PI * 2; const v = 30 + Math.random() * 120; bits.push({ x: cx + Math.random() * 20 - 10, y: ground - 45 + Math.random() * 40 - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 45, t: 0, color: ['#ff9db4', '#ffd76e', '#fff6c9', '#a5e08c', '#8fd3ff', '#d2aaff'][i % 6], heart: i % 3 === 0 }); }
    });

    if (swing > 0 && near < 1) {
      ctx.globalCompositeOperation = 'lighter';
      const power = Math.min(1, swing * 1.6) * (1 - near);
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI + ((i + 0.5 + Math.sin(t * 0.8 + i) * 0.2) / 9) * Math.PI;
        ctx.fillStyle = `rgb(255 214 120 / ${0.13 * power})`;
        ctx.beginPath(); ctx.moveTo(cx, ground - 36);
        for (const d of [-0.07, 0.07]) ctx.lineTo(cx + Math.cos(a + d) * 330, ground - 36 + Math.sin(a + d) * 330);
        ctx.fill();
      }
      ctx.fillStyle = `rgb(255 220 140 / ${0.32 * power})`;
      ctx.beginPath(); ctx.moveTo(cx - HALF, ground); ctx.lineTo(cx + HALF, ground); ctx.lineTo(cx + 78, h); ctx.lineTo(cx - 78, h); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }

    const walk = clamp((t - 0.45) / 1.25);
    const enter = smooth((u - 0.95) / 0.6);
    const from = h + 44;
    const mat = ground + 21;
    const y = from + (mat - from) * walk - enter * 26;
    const moving = (walk > 0 && walk < 1) || (enter > 0 && enter < 1);
    const cheer = u > 0.45 && enter === 0 ? Math.abs(Math.sin((u - 0.45) * 13)) * 5 : 0;
    ctx.globalAlpha = 1 - smooth((enter - 0.45) / 0.5);
    if (ctx.globalAlpha > 0) {
      const alpha = ctx.globalAlpha;
      const frogY = Math.max(mat + 1, y + 16) - enter * 26;
      const hop = moving ? Math.abs(Math.sin(t * 11)) * 7 : u > 0.45 && enter === 0 ? Math.abs(Math.sin((u - 0.45) * 13 + 1)) * 9 : 0;
      drawArtist(ctx, cx, Math.round(y - cheer), 'up', moving ? Math.floor(t * 9) % 4 : 0, false, dress);
      ctx.globalAlpha = alpha;
      if (s.met) drawCritter(ctx, 'frog', cx + 22, Math.round(frogY), 'up', hop > 1 ? 1 : 0, Math.round(hop));
    }
    ctx.globalAlpha = 1;

    bits = bits.filter((b) => (b.t += dt) < 1.7);
    for (const b of bits) {
      b.vy += 95 * dt; b.vx *= 1 - dt * 0.9; b.x += b.vx * dt; b.y += b.vy * dt;
      ctx.globalAlpha = clamp((1.7 - b.t) * 2);
      if (b.heart) heart(ctx, b.color, Math.round(b.x), Math.round(b.y)); else px(ctx, b.color, b.x, b.y, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (t < 0.8) irisHeart(ctx, w, h, cx, ground - 40, reach(w, h) * smooth(t / 0.8) ** 1.6);

    if (u > 2.4) { stop(); return; }
    requestAnimationFrame(draw);
  };
  const stop = () => {
    removeEventListener('resize', fit);
    removeEventListener('keydown', hurry);
    over();
  };
  const still = () => {
    if (loaded() < 1) { setTimeout(still, 60); return; }
    opened();
    stop();
  };
  if (calm) { ctx.fillStyle = DUSK; ctx.fillRect(0, 0, w, h); still(); } else requestAnimationFrame(draw);
  return { opening, done };
}
