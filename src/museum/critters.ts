import { px, sheet, type Ctx, type Dir } from './art';

export type Kind = 'frog' | 'duck' | 'bunny';
type Part = [x: number, y: number, rx: number, ry: number, color: string];

export const LINE = '#4d3048';
const cache = new Map<string, HTMLCanvasElement>();

export function blob(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string) {
  for (let v = -ry; v <= ry; v++) {
    const half = Math.round(rx * Math.sqrt(1 - (v / (ry + 0.6)) ** 2));
    px(ctx, color, x - half, y + v, half * 2 + 1);
  }
}

export function blobs(ctx: Ctx, parts: Part[]) {
  for (const [x, y, rx, ry] of parts) blob(ctx, x, y, rx + 1, ry + 1, LINE);
  for (const [x, y, rx, ry, color] of parts) blob(ctx, x, y, rx, ry, color);
}

const SKIN: Record<Exclude<Kind, 'frog'>, { main: string; light: string; shade: string; wear: string; wearDark: string }> = {
  duck: { main: '#ffe27a', light: '#fff3bd', shade: '#f0c44f', wear: '#7f8be0', wearDark: '#5e69bf' },
  bunny: { main: '#fff4ec', light: '#ffffff', shade: '#ecd6d2', wear: '#8fc99b', wearDark: '#6aa878' },
};

function bigEye(ctx: Ctx, x: number, y: number, iris: string) {
  px(ctx, LINE, x + 1, y, 2, 6);
  px(ctx, LINE, x, y + 1, 4, 4);
  px(ctx, '#ffffff', x + 1, y + 1, 2, 2);
  px(ctx, iris, x + 1, y + 4, 2);
}

function frog(ctx: Ctx, dir: Dir, squash: number, blink: boolean) {
  const side = dir === 'left' || dir === 'right';
  if (dir === 'left') { ctx.translate(33, 0); ctx.scale(-1, 1); }
  const main = '#93c47d';
  const cream = '#e6edc6';
  const wide = 10 - squash;
  const tall = 6 + squash;
  const y = 38 - tall;
  const top = y - tall;
  const eyes = side ? [15, 23] : [10, 22];
  blobs(ctx, [
    [10, 38, 2, 1, '#7dae69'], [22, 38, 2, 1, '#7dae69'],
    ...eyes.map((eye): Part => [eye, top + 1, 4, 4, main]),
    [16, y, wide, tall, main],
  ]);
  if (dir === 'up') {
    px(ctx, '#b3d99f', 12, top + 4, 3); px(ctx, '#b3d99f', 18, top + 4, 3);
    return;
  }
  blob(ctx, side ? 19 : 16, y + 3, 5, Math.max(1, tall - 4), cream);
  for (const eye of eyes) {
    if (blink) px(ctx, LINE, eye - 2, top + 2, 4);
    else bigEye(ctx, eye - 2, top - 1, '#6d8f5c');
  }
  const mouth = side ? 20 : 16;
  px(ctx, LINE, mouth - 2, y - 1); px(ctx, LINE, mouth - 1, y, 3); px(ctx, LINE, mouth + 2, y - 1);
  for (const cheek of side ? [13] : [8, 22]) px(ctx, '#ee9aa7', cheek, y, 3, 2);
}

function critter(kind: Kind, dir: Dir, squash: number, blink: boolean): HTMLCanvasElement {
  const key = `${kind}${dir}${squash}${blink}`;
  const known = cache.get(key);
  if (known) return known;
  const [canvas, ctx] = sheet(33, 42);
  if (kind === 'frog') {
    frog(ctx, dir, squash, blink);
    cache.set(key, canvas);
    return canvas;
  }
  const c = SKIN[kind];
  const side = dir === 'left' || dir === 'right';
  if (dir === 'left') { ctx.translate(33, 0); ctx.scale(-1, 1); }
  const x = 16;
  const ground = 39;
  const head = ground - 13 - squash * 2;
  const wide = 9 - squash;
  const foot = kind === 'duck' ? '#ff9f5a' : c.shade;
  const lean = side ? 2 : 0;

  const parts: Part[] = side
    ? [[x - 3, ground - 1 + (squash > 0 ? 1 : 0), 4, 1, foot], [x + 4, ground - 1, 3, 1, foot]]
    : [[x - 5, ground - 1, 3, 1, foot], [x + 5, ground - 1, 3, 1, foot]];
  if (kind === 'bunny') {
    const ears = side ? [x - 1, x + 4] : [x - 4, x + 4];
    for (const ear of ears) parts.push([ear, head - 10, 2, 6, c.main]);
  }
  if (kind === 'duck' && side) parts.push([x - 7, ground - 7, 2, 2, c.main]);
  if (kind === 'bunny' && side) parts.push([x - 7, ground - 5, 2, 2, c.light]);
  parts.push([x, ground - 6, 6 - Math.min(0, squash), 4, c.main], [x + lean, head, wide, 6 + Math.max(0, squash), c.main]);
  blobs(ctx, parts);

  if (dir === 'up') {
    blob(ctx, x, head - 3, 4, 1, c.light);
    if (kind === 'bunny') blob(ctx, x, ground - 5, 2, 2, c.light);
  } else {
    if (!side) blob(ctx, x, ground - 5, 4, 3, c.light);
    const eyes = side ? [x + 7] : [x - 4, x + 4];
    const eyeY = head - 2;
    for (const eye of eyes) {
      if (blink) px(ctx, LINE, eye - 1, eyeY + 2, 3);
      else {
        px(ctx, LINE, eye - 1, eyeY, 3, 4);
        px(ctx, '#ffffff', eye - 1, eyeY, 1, 2);
      }
    }
    const cheeks = side ? [x + 4] : [x - 7, x + 5];
    for (const cheek of cheeks) px(ctx, '#ff9db4', cheek, head + 2, 3, 2);
    const mouth = side ? x + 8 : x;
    if (kind === 'duck') {
      blob(ctx, side ? x + 12 : x, head + 1, 3, 1, LINE);
      px(ctx, '#ff9f5a', side ? x + 9 : x - 2, head, 5, 2);
    } else {
      px(ctx, '#ff8fb0', mouth - 1, head + 1, 3); px(ctx, LINE, mouth, head + 2, 1, 2);
    }
  }
  if (kind === 'bunny' && dir !== 'up') for (const ear of side ? [x - 1, x + 4] : [x - 4, x + 4]) px(ctx, '#ffc2cf', ear, head - 14, 1, 7);

  const neck = ground - 8;
  const scarf = 6;
  px(ctx, LINE, x - scarf - 1, neck, scarf * 2 + 3, 4);
  px(ctx, c.wear, x - scarf, neck, scarf * 2 + 1, 3);
  px(ctx, c.wearDark, x - scarf, neck + 2, scarf * 2 + 1);
  if (dir === 'up' || side) { px(ctx, LINE, x - scarf - 1, neck + 2, 5, 6); px(ctx, c.wear, x - scarf, neck + 2, 3, 5); }
  if (kind === 'duck') {
    blob(ctx, x + lean, head - 6, 6, 2, LINE);
    blob(ctx, x + lean, head - 7, 5, 2, c.wear);
    px(ctx, c.wearDark, x + lean - 5, head - 5, 11);
  }
  cache.set(key, canvas);
  return canvas;
}

export function drawCritter(ctx: Ctx, kind: Kind, x: number, y: number, dir: Dir, squash = 0, lift = 0, blink = false) {
  const shade = 7 - Math.min(3, lift / 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgb(70 30 70 / .22)';
  ctx.fillRect(-shade, -2, shade * 2, 3);
  ctx.fillRect(-shade + 2, -3, shade * 2 - 4, 5);
  ctx.drawImage(critter(kind, dir, squash, blink), -16, -40 - lift);
  ctx.restore();
}

const HAIR = '#4c3430';
const HAIR_LIGHT = '#785448';
const FACE = '#f3cbaa';
const TOP = '#a3b39f';
const TOP_SHADE = '#869783';

function curl(ctx: Ctx, x: number, y: number, flip: 1 | -1) {
  px(ctx, HAIR_LIGHT, x, y, 1, 3);
  px(ctx, HAIR_LIGHT, x + flip, y + 3, 1, 2);
  px(ctx, HAIR_LIGHT, x + (flip > 0 ? 2 : -3), y + 5, 2, 1);
}

function artist(dir: Dir, step: number, blink: boolean): HTMLCanvasElement {
  const key = `artist${dir}${step}${blink}`;
  const known = cache.get(key);
  if (known) return known;
  const [canvas, ctx] = sheet(33, 42);
  const side = dir === 'left' || dir === 'right';
  if (dir === 'left') { ctx.translate(33, 0); ctx.scale(-1, 1); }

  const shoe = (x: number, raised: boolean) => {
    const up = raised ? 1 : 0;
    blobs(ctx, [[x, 36 - up, 1, 2, '#7485b5'], [x, 38 - up, 2, 1, '#f4eef2']]);
  };
  if (side) {
    if (step === 1) { shoe(13, true); shoe(18, false); }
    else if (step === 3) { shoe(18, true); shoe(13, false); }
    else { shoe(15, false); }
  } else { shoe(13, step === 1); shoe(19, step === 3); }

  ctx.translate(0, -(step % 2));
  const swing = step === 1 ? 1 : step === 3 ? -1 : 0;
  const body: Part[] = side
    ? [[15, 31, 4, 4, TOP], [15 + swing * 2, 31, 1, 2, TOP_SHADE]]
    : [[16, 31, 5, 4, TOP], [10, 31 + swing, 1, 2, TOP], [22, 31 - swing, 1, 2, TOP]];

  if (side) {
    const hair: Part[] = [[14, 14, 11, 10, HAIR], [6, 22, 4, 5, HAIR], [7, 28, 4, 3, HAIR], [11, 25, 4, 5, HAIR]];
    blobs(ctx, body);
    blobs(ctx, hair);
    blob(ctx, 20, 18, 5, 6, FACE);
    blob(ctx, 19, 10, 5, 3, HAIR);
    blob(ctx, 14, 17, 2, 7, HAIR);
    px(ctx, LINE, 26, 14, 1, 8);
    curl(ctx, 5, 19, 1); curl(ctx, 10, 21, 1);
    px(ctx, HAIR_LIGHT, 11, 6, 7);
    if (blink) px(ctx, LINE, 21, 19, 3);
    else bigEye(ctx, 21, 14, '#8a5a48');
    px(ctx, '#ee9aa7', 18, 21, 3, 2);
    px(ctx, '#c4566a', 23, 22, 2);
  } else if (dir === 'up') {
    blobs(ctx, body);
    blobs(ctx, [[16, 14, 12, 10, HAIR], [6, 22, 4, 5, HAIR], [26, 22, 4, 5, HAIR], [7, 28, 4, 3, HAIR], [25, 28, 4, 3, HAIR], [13, 27, 4, 4, HAIR], [20, 27, 4, 4, HAIR]]);
    curl(ctx, 6, 18, 1); curl(ctx, 26, 18, -1); curl(ctx, 12, 20, 1); curl(ctx, 20, 20, -1);
    px(ctx, HAIR_LIGHT, 11, 6, 10);
  } else {
    blobs(ctx, [[16, 14, 12, 10, HAIR], [6, 22, 4, 5, HAIR], [26, 22, 4, 5, HAIR]]);
    blobs(ctx, body);
    px(ctx, FACE, 15, 27, 3); px(ctx, '#ffffff', 16, 28);
    blobs(ctx, [[6, 28, 3, 3, HAIR], [26, 28, 3, 3, HAIR]]);
    blob(ctx, 6, 24, 3, 4, HAIR); blob(ctx, 26, 24, 3, 4, HAIR);
    blob(ctx, 16, 18, 9, 7, FACE);
    blob(ctx, 10, 11, 6, 3, HAIR); blob(ctx, 22, 11, 6, 3, HAIR);
    px(ctx, HAIR, 6, 14, 3, 4); px(ctx, HAIR, 24, 14, 3, 4);
    px(ctx, HAIR, 13, 8, 7, 3);
    curl(ctx, 5, 21, 1); curl(ctx, 27, 21, -1);
    px(ctx, HAIR_LIGHT, 9, 7, 5); px(ctx, HAIR_LIGHT, 19, 7, 5);
    for (const eye of [9, 20]) {
      if (blink) px(ctx, LINE, eye, 19, 4);
      else bigEye(ctx, eye, 15, '#8a5a48');
    }
    px(ctx, '#ee9aa7', 8, 21, 3, 2); px(ctx, '#ee9aa7', 22, 21, 3, 2);
    px(ctx, '#c4566a', 15, 22); px(ctx, '#c4566a', 16, 23); px(ctx, '#c4566a', 17, 22);
  }
  cache.set(key, canvas);
  return canvas;
}

export function drawArtist(ctx: Ctx, x: number, y: number, dir: Dir, step: number, blink: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgb(70 30 70 / .22)';
  ctx.fillRect(-8, -2, 16, 3);
  ctx.fillRect(-6, -3, 12, 5);
  ctx.drawImage(artist(dir, step, blink), -16, -40);
  ctx.restore();
}
