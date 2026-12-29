import { px, sheet, type Ctx } from './art';
import { LINE, blob, blobs } from './critters';
import { RIPE, type CropId, type Plot } from './garden';
import type { ItemId } from './life';
import { EMOTES, GIFT_ICONS } from './wear';
import type { Emote } from './wire';

const LEAF = '#6fae6b';
const LEAF_LIGHT = '#9ad089';

const fruit = {
  strawberry(c: Ctx, x: number, y: number) {
    px(c, LINE, x - 3, y - 2, 7, 5); px(c, LINE, x - 2, y + 2, 5, 2); px(c, LINE, x - 1, y + 4, 3, 1);
    px(c, '#e8566d', x - 2, y - 1, 5, 3); px(c, '#e8566d', x - 1, y + 2, 3, 1); px(c, '#e8566d', x, y + 3);
    px(c, '#f8b0b4', x - 1, y); px(c, '#f8b0b4', x + 1, y + 1); px(c, LEAF_LIGHT, x - 2, y - 2, 5, 1);
  },
  tomato(c: Ctx, x: number, y: number) {
    blobs(c, [[x, y, 2, 2, '#e8604f']]); px(c, '#f6a08c', x - 1, y - 1); px(c, LEAF, x - 1, y - 3, 3, 1);
  },
};

const ICONS: Record<string, (c: Ctx) => void> = {
  hoe(c) {
    for (let i = 0; i < 10; i++) { px(c, LINE, 2 + i, 12 - i, 4, 3); }
    for (let i = 0; i < 10; i++) px(c, '#c48f63', 3 + i, 13 - i, 2, 1);
    px(c, LINE, 7, 0, 8, 4); px(c, LINE, 11, 2, 4, 6); px(c, '#b9c4d8', 8, 1, 6, 2); px(c, '#94a2bd', 12, 3, 2, 4);
  },
  can(c) {
    px(c, LINE, 4, 1, 7, 2); px(c, LINE, 3, 2, 2, 4); px(c, LINE, 10, 2, 2, 4);
    for (let i = 0; i < 5; i++) px(c, LINE, 11 + Math.floor(i * 0.8), 10 - i, 3, 3);
    px(c, LINE, 12, 3, 4, 4); px(c, '#b9d8e0', 13, 4, 2, 2);
    px(c, LINE, 2, 5, 11, 10); px(c, '#7fb6c9', 3, 6, 9, 8); px(c, '#a9d5de', 3, 6, 9, 2); px(c, '#6298ad', 3, 12, 9, 2);
  },
  strawberry(c) {
    blobs(c, [[8, 7, 5, 3, '#e8566d'], [8, 10, 3, 3, '#e8566d']]); blob(c, 8, 7, 5, 3, '#e8566d'); blob(c, 6, 6, 1, 1, '#f58c97');
    for (const [x, y] of [[5, 8], [8, 7], [11, 8], [7, 10], [9, 12]]) px(c, '#fbd9a5', x, y);
    px(c, LINE, 4, 2, 9, 3); px(c, LEAF, 5, 3, 7, 1); px(c, LEAF_LIGHT, 7, 2, 3, 1);
  },
  carrot(c) {
    for (let i = 0; i < 10; i++) { const w = Math.max(1, 6 - Math.floor(i * 0.55)); px(c, LINE, 8 - w / 2 - 1, 5 + i, w + 2, 2); }
    for (let i = 0; i < 9; i++) { const w = Math.max(1, 6 - Math.floor(i * 0.6)); px(c, '#f29a4e', 8 - w / 2, 5 + i, w); }
    px(c, '#d97d36', 7, 7, 3); px(c, '#d97d36', 6, 10, 2); px(c, '#fcc07c', 6, 6, 1, 3);
    px(c, LINE, 4, 0, 8, 5); px(c, LEAF, 5, 1, 2, 4); px(c, LEAF_LIGHT, 7, 1, 2, 4); px(c, LEAF, 9, 1, 2, 4);
  },
  tomato(c) { blobs(c, [[8, 9, 5, 4, '#e8604f']]); blob(c, 6, 8, 1, 1, '#f8a48f'); px(c, LINE, 5, 3, 7, 3); px(c, LEAF, 6, 4, 5, 1); px(c, LEAF_LIGHT, 8, 3, 1, 2); },
  pumpkin(c) {
    blobs(c, [[4, 9, 3, 4, '#ee9447'], [12, 9, 3, 4, '#ee9447'], [8, 9, 3, 4, '#f7ab5c']]);
    px(c, '#d47a35', 5, 6, 1, 7); px(c, '#d47a35', 11, 6, 1, 7); px(c, '#fccb8b', 7, 6, 1, 4);
    px(c, LINE, 6, 1, 4, 4); px(c, LEAF, 7, 2, 2, 3);
  },
  tulip(c) {
    px(c, LINE, 7, 7, 3, 9); px(c, LEAF, 8, 7, 1, 8); px(c, LINE, 3, 9, 5, 5); px(c, LEAF_LIGHT, 4, 10, 3, 3); px(c, LINE, 9, 8, 5, 5); px(c, LEAF, 10, 9, 3, 3);
    blobs(c, [[8, 4, 3, 3, '#f392a4']]); px(c, LINE, 6, 0, 1, 1); px(c, '#fbc3cc', 6, 2, 2, 4); px(c, '#d96a88', 8, 1, 1, 5);
  },
  sunflower(c) {
    px(c, LINE, 7, 9, 3, 8); px(c, LEAF, 8, 10, 1, 7); px(c, LINE, 10, 11, 5, 4); px(c, LEAF_LIGHT, 11, 12, 3, 2);
    blobs(c, [[8, 6, 6, 5, '#f7c93f']]); for (const [x, y] of [[4, 3], [11, 3], [3, 8], [12, 8]]) px(c, '#fbe59a', x, y, 2, 1); blob(c, 8, 6, 3, 2, '#7d5648'); px(c, '#a57352', 7, 5, 2, 1);
  },
  melon(c) {
    blobs(c, [[8, 9, 7, 6, '#6fae6b']]); for (const x of [4, 8, 12]) for (let y = 4; y < 15; y += 2) px(c, '#3f7d55', x + (y % 4 ? 0 : 1), y, 1, 2); px(c, '#b6dd90', 4, 5, 3, 1); px(c, LINE, 7, 0, 3, 3); px(c, LEAF, 8, 1, 1, 2);
  },
  starfruit(c) {
    px(c, LINE, 6, 0, 5, 16); px(c, LINE, 1, 4, 15, 6); px(c, LINE, 2, 9, 5, 6); px(c, LINE, 10, 9, 5, 6);
    px(c, '#f3cf4b', 7, 1, 3, 12); px(c, '#f3cf4b', 2, 5, 13, 4); px(c, '#f3cf4b', 4, 8, 9, 3); px(c, '#f3cf4b', 3, 10, 3, 4); px(c, '#f3cf4b', 11, 10, 3, 4); px(c, '#fff1ab', 7, 3, 1, 6); px(c, '#fff1ab', 4, 6, 4, 1); px(c, '#c9d86a', 12, 7, 2, 1);
  },
  moonflower(c) {
    px(c, LINE, 7, 9, 3, 8); px(c, '#4d8a7a', 8, 10, 1, 7); px(c, LINE, 2, 11, 5, 4); px(c, '#6fae9b', 3, 12, 3, 2);
    blobs(c, [[4, 6, 3, 2, '#cfd8ff'], [12, 6, 3, 2, '#cfd8ff'], [8, 3, 2, 2, '#e8ecff'], [8, 9, 2, 2, '#aebcf5'], [8, 6, 3, 2, '#ffffff']]); px(c, '#fff1ab', 7, 5, 3, 3);
  },
  apple(c) { blobs(c, [[6, 9, 4, 4, '#e8606a'], [10, 9, 4, 4, '#e8606a']]); blob(c, 5, 8, 1, 2, '#f8a3a3'); px(c, LINE, 7, 1, 2, 5); px(c, LINE, 9, 1, 5, 4); px(c, LEAF_LIGHT, 10, 2, 3, 2); },
  egg(c) { blobs(c, [[8, 9, 4, 5, '#fbeedb']]); blob(c, 6, 7, 1, 2, '#ffffff'); px(c, '#e7cfb4', 6, 13, 5); },
  milk(c) {
    px(c, LINE, 3, 4, 11, 12); px(c, LINE, 5, 0, 7, 5); px(c, '#fdfaf6', 4, 5, 9, 10); px(c, '#fdfaf6', 6, 1, 5, 4); px(c, '#8fb7e0', 4, 9, 9, 4); px(c, '#f5a0b0', 6, 1, 5, 1); px(c, '#dcd2de', 12, 5, 1, 10);
  },
  cake(c) {
    px(c, LINE, 1, 6, 15, 9); px(c, '#fbe3b8', 2, 8, 13, 6); px(c, '#f392a4', 2, 10, 13, 1); px(c, '#fffaf4', 2, 7, 13, 2); for (const x of [3, 7, 12]) px(c, '#fffaf4', x, 9, 1, 1);
    fruit.strawberry(c, 8, 3);
  },
  soup(c) { blobs(c, [[8, 9, 6, 4, '#8d9cd6']]); px(c, LINE, 0, 5, 17, 5); blob(c, 8, 7, 6, 1, '#f2a65c'); px(c, '#fcd29b', 5, 7, 3); px(c, LEAF, 10, 7, 2); px(c, '#ffffff', 5, 1, 1, 3); px(c, '#ffffff', 9, 0, 1, 3); },
  eggs(c) { blobs(c, [[7, 9, 6, 4, '#6d6a80']]); px(c, LINE, 13, 8, 3, 3); blob(c, 7, 9, 5, 3, '#e8604f'); blob(c, 5, 9, 2, 1, '#fffaf0'); blob(c, 9, 9, 2, 1, '#fffaf0'); px(c, '#f7c04a', 5, 9); px(c, '#f7c04a', 9, 9); },
  pie(c) { for (let i = 0; i < 9; i++) px(c, LINE, 1 + i / 2, 4 + i, 15 - i, 3); for (let i = 0; i < 8; i++) px(c, '#ee9447', 2 + i / 2, 5 + i, 13 - i, 1); px(c, LINE, 0, 2, 17, 5); px(c, '#e8b97e', 1, 3, 15, 3); px(c, '#fffaf4', 6, 1, 5, 3); },
  crumble(c) { px(c, LINE, 1, 6, 15, 9); px(c, '#9aca99', 2, 9, 13, 5); px(c, '#b9e0b0', 2, 9, 13, 1); blobs(c, [[8, 6, 6, 2, '#dba768']]); for (const [x, y] of [[4, 5], [8, 4], [11, 6], [6, 7]]) px(c, '#f3cf98', x, y, 2, 1); },
};

const cache = new Map<string, HTMLCanvasElement>();
export function icon(id: ItemId | string): HTMLCanvasElement {
  const known = cache.get(id);
  if (known) return known;
  const [canvas, ctx] = sheet(17, 17);
  if (id.endsWith('-seed')) {
    px(ctx, LINE, 2, 1, 13, 15); px(ctx, '#f7e0b2', 3, 2, 11, 13); px(ctx, '#e3b98b', 3, 2, 11, 2); px(ctx, '#d6b898', 3, 14, 11, 1);
    ctx.drawImage(icon(id.replace('-seed', '')), 0, 0, 17, 17, 4, 5, 9, 9);
  } else if (id.startsWith('sticker-')) {
    px(ctx, LINE, 1, 2, 15, 13); px(ctx, LINE, 2, 1, 13, 15); px(ctx, '#fffaf4', 2, 2, 13, 13);
    ctx.translate(8, 9);
    EMOTES[id.slice(8) as Emote](ctx, 0, 0);
  } else if (ICONS[id]) ICONS[id](ctx);
  else GIFT_ICONS[id]?.(ctx, 8, 8);
  cache.set(id, canvas);
  return canvas;
}

const pictures = new Map<string, string>();
export function iconUrl(id: string) {
  if (!pictures.has(id)) pictures.set(id, icon(id).toDataURL());
  return pictures.get(id)!;
}

const plants = new Map<string, HTMLCanvasElement>();
function plantSprite(crop: CropId, stage: number) {
  const key = crop + stage;
  const known = plants.get(key);
  if (known) return known;
  const [canvas, c] = sheet(24, 30);
  const y = 27;
  if (stage === 0) {
    for (const [dx, dy] of [[8, -4], [13, -6], [15, -2], [10, -1]]) { px(c, LINE, dx - 1, y + dy - 1, 3, 3); px(c, '#f7e0b2', dx, y + dy); }
  } else if (stage === 1) {
    px(c, LINE, 11, y - 5, 3, 6); px(c, LEAF, 12, y - 5, 1, 5);
    blobs(c, [[9, y - 7, 2, 2, LEAF_LIGHT], [15, y - 8, 2, 2, LEAF_LIGHT]]);
    px(c, LEAF, 10, y - 6, 2, 2); px(c, LEAF, 13, y - 7, 2, 2);
  } else if (crop === 'tulip') {
    px(c, LINE, 11, y - 14, 3, 15); px(c, LEAF, 12, y - 13, 1, 13);
    blobs(c, [[9, y - 4, 1, 4, LEAF], [15, y - 4, 1, 4, LEAF_LIGHT]]);
    if (stage === RIPE) { blobs(c, [[12, y - 17, 3, 3, '#f392a4']]); px(c, '#fbc3cc', 10, y - 19, 2, 4); px(c, '#d96a88', 12, y - 20, 1, 5); }
    else blobs(c, [[12, y - 14, 1, 2, LEAF_LIGHT]]);
  } else if (crop === 'carrot') {
    if (stage === RIPE) { px(c, LINE, 8, y - 6, 9, 6); px(c, '#f29a4e', 9, y - 5, 7, 4); px(c, '#fcc07c', 10, y - 5, 2, 2); }
    blobs(c, [[12, y - 6, 2, 3, LEAF], [7, y - 11, 3, 3, LEAF], [17, y - 11, 3, 3, LEAF], [12, y - 14, 3, 4, LEAF_LIGHT]]);
    for (const [dx, dy] of [[6, -12], [17, -13], [8, -9], [15, -9]]) px(c, LEAF_LIGHT, dx, y + dy, 2, 1);
    for (const [dx, dy] of [[11, -16], [13, -13], [11, -11]]) px(c, LEAF, dx, y + dy, 1, 2);
  } else if (crop === 'sunflower' || crop === 'moonflower') {
    const stem = crop === 'sunflower' ? LEAF : '#4d8a7a';
    px(c, LINE, 11, y - 16, 3, 17); px(c, stem, 12, y - 15, 1, 15);
    blobs(c, [[8, y - 6, 3, 2, stem], [16, y - 9, 3, 2, stem]]);
    if (stage === RIPE) c.drawImage(icon(crop), 0, 0, 17, 12, 4, y - 26, 17, 12);
    else blobs(c, [[12, y - 16, 2, 2, LEAF_LIGHT]]);
  } else if (crop === 'starfruit') {
    px(c, LINE, 10, y - 10, 5, 11); px(c, '#c48f63', 11, y - 9, 3, 9);
    blobs(c, [[7, y - 12, 5, 4, LEAF], [17, y - 12, 5, 4, LEAF], [12, y - 17, 6, 5, LEAF]]);
    for (const [dx, dy] of [[8, -19], [14, -16], [5, -13]]) px(c, LEAF_LIGHT, dx, y + dy, 3, 1);
    if (stage === RIPE) for (const [dx, dy] of [[2, -14], [14, -13], [8, -21]]) c.drawImage(icon('starfruit'), 0, 0, 17, 17, dx, y + dy, 8, 8);
    else for (const [dx, dy] of [[6, -12], [16, -12], [11, -18]]) px(c, '#f3b8c0', dx, y + dy, 2, 2);
  } else if (crop === 'pumpkin' || crop === 'melon') {
    blobs(c, [[6, y - 5, 4, 3, LEAF], [17, y - 6, 4, 3, LEAF], [12, y - 9, 4, 3, LEAF_LIGHT]]);
    if (stage === RIPE) c.drawImage(icon(crop), 4, y - 15);
    else { px(c, LINE, 10, y - 8, 5, 5); px(c, '#f7c04a', 11, y - 7, 3, 3); }
  } else {
    const tall = crop === 'tomato' ? 5 : 0;
    if (tall) { px(c, LINE, 11, y - 21, 3, 21); px(c, '#c48f63', 12, y - 20, 1, 20); }
    blobs(c, [[7, y - 5, 4, 3, LEAF], [17, y - 5, 4, 3, LEAF], [12, y - 9 - tall, 6, 4, LEAF]]);
    for (const [dx, dy] of [[9, -11], [14, -10], [6, -7], [16, -7]]) px(c, LEAF_LIGHT, dx, y + dy - (dy < -8 ? tall : 0), 3, 1);
    if (stage === RIPE) for (const [dx, dy] of [[7, -5], [17, -6], [12, -9 - tall]]) (crop === 'tomato' ? fruit.tomato : fruit.strawberry)(c, dx, y + dy);
    else for (const [dx, dy] of [[7, -5], [16, -6], [12, -10 - tall]]) { px(c, '#fffaf4', dx, y + dy, 2, 2); }
  }
  plants.set(key, canvas);
  return canvas;
}

export function drawCrop(ctx: Ctx, plot: Plot, x: number, y: number, lean: number) {
  if (!plot.crop) return;
  const image = plantSprite(plot.crop, plot.stage);
  if (plot.stage === 0) { ctx.drawImage(image, x - 4, y - 30); return; }
  const cut = 14;
  ctx.drawImage(image, 0, 0, 24, cut, x - 4 + lean, y - 30, 24, cut);
  ctx.drawImage(image, 0, cut, 24, 30 - cut, x - 4, y - 30 + cut, 24, 30 - cut);
}
