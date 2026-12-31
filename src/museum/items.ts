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

const whiff = (c: Ctx, x: number, y: number) => { px(c, '#ffffff', x, y, 1, 2); px(c, '#ffffff', x + 1, y + 2, 1, 2); };
const cup = (c: Ctx, color: string, fill: string) => {
  blobs(c, [[8, 5, 6, 2, color]]); px(c, LINE, 13, 7, 4, 6); px(c, color, 14, 8, 2, 4); px(c, LINE, 2, 5, 13, 11); px(c, color, 3, 6, 11, 9); px(c, LINE, 3, 15, 11, 2); px(c, color, 4, 15, 9, 1); blob(c, 8, 5, 5, 1, fill);
};

const ICONS: Record<string, (c: Ctx) => void> = {
  bar(c) {
    for (let i = 0; i < 5; i++) px(c, LINE, 4 - i / 2, 4 + i, 11 + i, 1);
    px(c, LINE, 1, 8, 16, 6); px(c, LINE, 4, 3, 10, 1);
    for (let i = 0; i < 4; i++) px(c, '#fff0a8', 5 - i / 2, 4 + i, 8 + i, 1);
    px(c, '#efc04a', 2, 9, 14, 4); px(c, '#ffd95a', 2, 9, 14, 1); px(c, '#c98a22', 2, 12, 14, 1); px(c, '#fffbe0', 4, 10, 2, 1);
  },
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
  rice(c) {
    blobs(c, [[8, 6, 5, 3, '#fffdf6']]); px(c, '#f1e6d2', 5, 7, 7, 1); for (const [x, y] of [[6, 4], [9, 5], [11, 6]]) px(c, '#ffffff', x, y, 2, 1);
    px(c, LINE, 1, 8, 15, 5); px(c, LINE, 3, 12, 11, 3); px(c, LINE, 5, 14, 7, 2); px(c, '#6f8fd0', 2, 9, 13, 3); px(c, '#6f8fd0', 4, 12, 9, 2); px(c, '#a9c0ec', 2, 9, 13, 1); px(c, '#fffaf4', 5, 11, 2, 1); px(c, '#fffaf4', 10, 11, 2, 1);
  },
  dragonfruit(c) {
    blobs(c, [[8, 9, 5, 6, '#e8568f']]); blob(c, 9, 9, 3, 4, '#fffaf4');
    for (const [x, y] of [[8, 7], [10, 8], [8, 10], [11, 11], [9, 12], [9, 5]]) px(c, LINE, x, y);
    for (const [x, y] of [[2, 5], [1, 9], [3, 13]]) { px(c, LINE, x, y, 4, 3); px(c, '#9ad089', x + 1, y + 1, 2, 1); }
    px(c, LINE, 5, 0, 3, 4); px(c, '#9ad089', 6, 1, 1, 3); px(c, LINE, 9, 0, 3, 4); px(c, '#6fae6b', 10, 1, 1, 3); px(c, '#f8a3c4', 5, 6, 1, 3);
  },
  goldlotus(c) {
    blobs(c, [[3, 10, 2, 2, '#efc04a'], [13, 10, 2, 2, '#efc04a'], [5, 7, 2, 4, '#ffd95a'], [11, 7, 2, 4, '#ffd95a'], [8, 7, 2, 5, '#fff0a8']]);
    px(c, '#fffbe0', 7, 4, 1, 5); px(c, '#c98a22', 4, 12, 9, 1); px(c, '#fffbe0', 5, 5, 1, 3);
    px(c, LINE, 1, 13, 15, 3); px(c, LEAF, 2, 14, 13, 1); px(c, '#ffffff', 14, 2, 1, 3); px(c, '#ffffff', 13, 3, 3, 1);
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
  espresso(c) { px(c, LINE, 0, 13, 17, 3); px(c, '#dfe5f0', 1, 14, 15, 1); px(c, LINE, 3, 6, 10, 8); px(c, '#fffaf4', 4, 7, 8, 6); px(c, '#6d4334', 4, 7, 8, 2); px(c, LINE, 13, 8, 3, 4); px(c, '#fffaf4', 13, 9, 2, 2); whiff(c, 6, 1); whiff(c, 9, 2); },
  latte(c) { cup(c, '#fffaf4', '#c99263'); px(c, '#fffaf4', 6, 5, 2, 1); px(c, '#fffaf4', 9, 5, 2, 1); px(c, '#fffaf4', 7, 6, 3, 1); px(c, '#c9566f', 4, 10, 9, 3); },
  matcha(c) { cup(c, '#fffaf4', '#9ecb77'); px(c, '#d8edbb', 6, 5, 5, 1); px(c, '#6fae6b', 4, 10, 9, 3); },
  rosematcha(c) { px(c, LINE, 3, 2, 11, 15); px(c, '#f7b3c4', 4, 3, 9, 5); px(c, '#fff1ec', 4, 8, 9, 2); px(c, '#9ecb77', 4, 10, 9, 6); px(c, '#fffaf4', 5, 4, 1, 10); px(c, LINE, 10, 0, 2, 4); px(c, '#c9566f', 10, 0, 1, 4); blob(c, 7, 3, 1, 1, '#e8566d'); },
  tea(c) { cup(c, '#9db8ec', '#c8823c'); px(c, LINE, 11, 0, 5, 7); px(c, '#f2b43c', 12, 2, 3, 4); px(c, '#fffaf4', 12, 0, 3, 1); },
  cocoa(c) { cup(c, '#e8606a', '#7d4d3a'); px(c, '#fffaf4', 5, 3, 3, 3); px(c, '#fffaf4', 9, 4, 3, 2); px(c, '#dcd2de', 7, 5, 1, 1); },
  boba(c) { px(c, LINE, 3, 4, 11, 13); px(c, '#e8c7a0', 4, 5, 9, 11); px(c, '#f6e2c8', 5, 6, 1, 8); px(c, LINE, 2, 3, 13, 2); px(c, '#fffaf4', 3, 3, 11, 1); px(c, LINE, 8, 0, 3, 4); px(c, '#f392a4', 9, 0, 1, 4); for (const [x, y] of [[5, 13], [8, 14], [11, 13], [7, 11], [10, 11]]) px(c, '#4d3048', x, y, 2, 2); },
  icedcoffee(c) { px(c, LINE, 3, 3, 11, 14); px(c, '#8a5236', 4, 4, 9, 7); px(c, '#c08a5c', 4, 10, 9, 2); px(c, '#fff1d4', 4, 12, 9, 4); for (const [x, y] of [[5, 5], [9, 7]]) { px(c, '#e3f1f2', x, y, 3, 3); px(c, '#ffffff', x, y); } px(c, LINE, 9, 0, 3, 5); px(c, '#e8606a', 10, 0, 1, 5); },
  numansom(c) { px(c, LINE, 0, 5, 12, 9); px(c, '#4f8f58', 1, 6, 10, 7); px(c, '#7fbf74', 1, 6, 10, 2); for (const x of [3, 7]) px(c, '#eac98a', x, 6, 1, 7); blob(c, 12, 9, 4, 5, LINE); blob(c, 12, 9, 3, 4, '#fff8e4'); blob(c, 12, 9, 1, 2, '#f2c95c'); px(c, '#d98a7c', 12, 9); },
  croissant(c) { blobs(c, [[3, 11, 2, 2, '#d9954a'], [13, 11, 2, 2, '#d9954a'], [5, 8, 2, 3, '#e8ac5c'], [11, 8, 2, 3, '#e8ac5c'], [8, 7, 3, 4, '#f0bd72']]); for (const x of [5, 10]) px(c, '#c27d38', x, 5, 1, 5); px(c, '#fbdca0', 7, 4, 2, 1); },
  muffin(c) { px(c, LINE, 3, 9, 11, 8); px(c, '#9db8ec', 4, 10, 9, 6); for (const x of [6, 9, 12]) px(c, '#7f9bd8', x, 10, 1, 6); blobs(c, [[8, 6, 6, 4, '#e6b06c']]); px(c, '#f7d49a', 5, 3, 5, 1); for (const [x, y] of [[4, 6], [8, 4], [11, 6], [7, 8]]) px(c, '#5b5fa8', x, y, 2, 2); },
  cookie(c) { blobs(c, [[8, 8, 6, 6, '#dba768']]); px(c, '#f3cf98', 5, 4, 4, 1); for (const [x, y] of [[5, 6], [10, 5], [7, 10], [11, 10], [4, 10]]) px(c, '#6d4334', x, y, 2, 2); },
  cheesecake(c) { for (let i = 0; i < 6; i++) px(c, LINE, 11 - i * 2, 3 + i, 5 + i * 2, 1); px(c, LINE, 0, 8, 17, 8); px(c, '#fff1c4', 1, 9, 15, 4); px(c, '#c98a4b', 1, 13, 15, 2); for (let i = 1; i < 6; i++) px(c, '#fbe3a5', 12 - i * 2, 3 + i, 3 + i * 2, 1); fruit.strawberry(c, 11, 4); },
  macaron(c) { px(c, LINE, 2, 3, 13, 11); px(c, LINE, 1, 5, 15, 7); px(c, '#f5a9ba', 3, 4, 11, 3); px(c, '#f5a9ba', 2, 6, 13, 1); px(c, '#fffaf4', 2, 8, 13, 1); px(c, '#f5a9ba', 2, 10, 13, 1); px(c, '#e58ca2', 3, 11, 11, 2); px(c, '#fcd3dc', 4, 4, 5, 1); },
  crumble(c) { px(c, LINE, 1, 6, 15, 9); px(c, '#9aca99', 2, 9, 13, 5); px(c, '#b9e0b0', 2, 9, 13, 1); blobs(c, [[8, 6, 6, 2, '#dba768']]); for (const [x, y] of [[4, 5], [8, 4], [11, 6], [6, 7]]) px(c, '#f3cf98', x, y, 2, 1); },
};

const coin = (c: Ctx, x: number, y: number, r = 3) => { blob(c, x, y, r + 1, r + 1, LINE); blob(c, x, y, r, r, '#efc04a'); px(c, '#fff1ab', x - r + 1, y - 1, 1, 2); px(c, '#b8811f', x, y - 1, 1, 3); };
const arrow = (c: Ctx, x: number, y: number, color: string) => { px(c, LINE, x - 1, y - 1, 5, 9); px(c, LINE, x - 3, y + 1, 9, 4); px(c, color, x + 1, y); px(c, color, x, y + 1, 3); px(c, color, x - 1, y + 2, 5); px(c, color, x - 2, y + 3, 7); px(c, color, x, y + 4, 3, 3); };
const shrink = (c: Ctx, id: string, x: number, y: number, size: number) => c.drawImage(icon(id), 0, 0, 17, 17, x, y, size, size);

Object.assign(ICONS, {
  gold(c) { for (const [x, y] of [[4, 13], [12, 13], [8, 9], [8, 4]]) coin(c, x, y); },
  value(c) { shrink(c, 'strawberry', -1, 1, 13); coin(c, 12, 12); px(c, '#fff1ab', 12, 1, 1, 5); px(c, '#fff1ab', 10, 3, 5, 1); },
  'big-can'(c) { shrink(c, 'can', -1, 3, 14); arrow(c, 12, 1, '#86d06f'); },
  pace(c) { px(c, LINE, 4, 7, 3, 9); px(c, LEAF, 5, 8, 1, 7); blobs(c, [[3, 6, 2, 2, LEAF_LIGHT], [8, 5, 2, 2, LEAF_LIGHT]]); px(c, LINE, 1, 14, 9, 3); px(c, '#a57352', 2, 15, 7, 1); for (const [x, y, w] of [[13, 1, 3], [12, 3, 3], [11, 5, 5], [13, 7, 2], [12, 9, 2], [11, 11, 2]]) px(c, LINE, x - 1, y - 1, w + 2, 4); for (const [x, y, w] of [[13, 1, 3], [12, 3, 3], [11, 5, 5], [13, 7, 2], [12, 9, 2], [11, 11, 2]]) px(c, '#f7d154', x, y, w, 2); },
  lucky(c) { px(c, LINE, 8, 9, 3, 7); px(c, LEAF, 9, 9, 1, 6); blobs(c, [[5, 4, 2, 2, LEAF], [11, 4, 2, 2, LEAF], [5, 9, 2, 2, LEAF], [11, 9, 2, 2, LEAF]]); for (const [x, y] of [[4, 3], [10, 3], [4, 8], [10, 8]]) px(c, '#b6dd90', x, y, 2, 1); px(c, LEAF_LIGHT, 7, 6, 3, 2); },
  golden(c) { shrink(c, 'carrot', -1, 1, 15); c.globalCompositeOperation = 'source-atop'; px(c, 'rgb(255 205 60 / .62)', 0, 0, 17, 17); c.globalCompositeOperation = 'source-over'; for (const [x, y] of [[13, 4], [14, 12]]) { px(c, '#fff0a8', x, y - 2, 1, 5); px(c, '#fff0a8', x - 2, y, 5, 1); } },
  orders(c) { shrink(c, 'order', -1, 2, 14); arrow(c, 12, 1, '#86d06f'); },
  jar(c) { px(c, LINE, 3, 1, 11, 4); px(c, '#c48f63', 4, 2, 9, 2); px(c, LINE, 2, 4, 13, 13); px(c, '#d5f0ee', 3, 5, 11, 11); px(c, '#efc04a', 3, 10, 11, 6); px(c, '#ffd95a', 3, 9, 4, 2); px(c, '#ffd95a', 9, 8, 4, 3); for (const [x, y] of [[5, 12], [9, 13], [11, 11]]) px(c, '#fff1ab', x, y, 2, 1); px(c, '#ffffff', 4, 6, 1, 8); },
  wide(c) { for (const x of [0, 6, 12]) { px(c, LINE, x, 11, 5, 6); px(c, '#a57352', x + 1, 12, 3, 4); } c.drawImage(icon('hoe'), 0, 0, 17, 17, 3, -1, 13, 13); },
  auto(c) { px(c, LINE, 7, 8, 3, 8); px(c, '#b9c4d8', 8, 8, 1, 7); px(c, LINE, 4, 14, 9, 3); px(c, '#94a2bd', 5, 15, 7, 1); px(c, LINE, 5, 5, 7, 4); px(c, '#5b9bd0', 6, 6, 5, 2); for (const [x, y] of [[1, 6], [3, 2], [8, 0], [13, 2], [15, 6]]) { px(c, LINE, x - 1, y - 1, 3, 4); px(c, '#8acad2', x, y, 1, 2); } },
  land(c) { px(c, LINE, 0, 11, 17, 6); px(c, '#86bc7c', 1, 12, 15, 2); px(c, '#a57352', 1, 14, 15, 2); px(c, LINE, 7, 7, 3, 6); px(c, '#c48f63', 8, 7, 1, 5); px(c, LINE, 2, 1, 13, 7); px(c, '#fff4d8', 3, 2, 11, 5); coin(c, 8, 4, 1); },
  crate(c) { shrink(c, 'carrot', 0, 0, 9); shrink(c, 'tomato', 6, 0, 9); px(c, LINE, 0, 7, 17, 10); px(c, '#dba878', 1, 8, 15, 8); px(c, LINE, 1, 11, 15, 1); px(c, '#b98256', 2, 9, 2, 6); px(c, '#b98256', 13, 9, 2, 6); },
  order(c) { px(c, LINE, 1, 1, 15, 15); px(c, '#c48f63', 2, 2, 13, 13); px(c, '#fffaf4', 4, 4, 9, 10); px(c, '#e8566d', 8, 3, 1, 2); for (const y of [7, 9, 11]) px(c, '#8b8494', 5, y, 7 - (y % 3), 1); },
  level(c) { px(c, LINE, 6, 0, 5, 17); px(c, LINE, 0, 4, 17, 6); px(c, LINE, 2, 9, 13, 7); px(c, '#f7d154', 7, 1, 3, 12); px(c, '#f7d154', 1, 5, 15, 4); px(c, '#f7d154', 4, 8, 9, 4); px(c, '#f7d154', 3, 11, 4, 4); px(c, '#f7d154', 10, 11, 4, 4); px(c, '#fff1ab', 7, 3, 1, 5); px(c, '#fff1ab', 3, 6, 5, 1); },
  bag(c) { for (let i = 0; i < 12; i++) px(c, LINE, 2 + i, 6 - Math.round(Math.sin((i / 11) * Math.PI) * 5), 2, 3); px(c, LINE, 0, 6, 17, 4); px(c, '#eac290', 1, 7, 15, 2); px(c, LINE, 1, 9, 15, 7); px(c, '#dba878', 2, 10, 13, 5); for (let x = 3; x < 14; x += 3) px(c, '#b98256', x, 11, 1, 3); },
  frame(c) { px(c, LINE, 0, 1, 17, 14); px(c, '#efc04a', 1, 2, 15, 12); px(c, LINE, 3, 4, 11, 8); px(c, '#8acad2', 4, 5, 9, 4); px(c, '#86bc7c', 4, 9, 9, 2); px(c, '#fff1ab', 10, 5, 2, 2); },
  chat(c) { px(c, LINE, 2, 2, 13, 10); px(c, LINE, 1, 3, 15, 8); px(c, LINE, 4, 12, 4, 2); px(c, LINE, 4, 14, 2, 1); px(c, '#fffaf4', 2, 3, 13, 8); px(c, '#fffaf4', 5, 11, 2, 2); for (const x of [4, 8, 12]) px(c, '#e8566d', x, 6, 2, 2); },
  'sound-on'(c) { px(c, LINE, 1, 6, 5, 6); px(c, LINE, 5, 3, 5, 12); px(c, '#e8566d', 2, 7, 4, 4); px(c, '#e8566d', 6, 5, 3, 8); px(c, LINE, 12, 6, 1, 6); px(c, LINE, 15, 3, 1, 12); },
  'sound-off'(c) { px(c, LINE, 1, 6, 5, 6); px(c, LINE, 5, 3, 5, 12); px(c, '#cdbba8', 2, 7, 4, 4); px(c, '#cdbba8', 6, 5, 3, 8); for (let i = 0; i < 5; i++) { px(c, LINE, 12 + i, 7 + i); px(c, LINE, 16 - i, 7 + i); } },
  home(c) { for (let i = 0; i < 8; i++) px(c, LINE, 8 - i, i, 1 + i * 2, 2); for (let i = 2; i < 8; i++) px(c, '#f0a5b6', 9 - i, i, i * 2 - 1); px(c, LINE, 2, 8, 13, 9); px(c, '#f8e6c6', 3, 8, 11, 8); px(c, LINE, 6, 10, 5, 7); px(c, '#8fc99b', 7, 11, 3, 5); },
  lights(c) { px(c, LINE, 0, 3, 5, 1); px(c, LINE, 4, 4, 9, 1); px(c, LINE, 12, 3, 5, 1); for (const [x, y, color] of [[3, 6, '#f9b7c1'], [8, 8, '#f7d154'], [13, 6, '#8d9cd6']] as const) { px(c, LINE, x - 2, y - 2, 5, 7); px(c, color, x - 1, y, 3, 4); px(c, '#fffaf4', x - 1, y); } },
} satisfies Record<string, (c: Ctx) => void>);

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
  } else if (crop === 'rice') {
    for (const [dx, tall] of [[6, 13], [9, 17], [12, 19], [15, 17], [18, 13]]) { px(c, LINE, dx - 1, y - tall, 3, tall + 1); px(c, dx % 2 ? LEAF_LIGHT : LEAF, dx, y - tall + 1, 1, tall - 1); }
    if (stage === RIPE) for (const [dx, tall] of [[5, 15], [9, 20], [13, 22], [17, 18], [20, 13]]) { blob(c, dx, y - tall + 2, 2, 3, LINE); blob(c, dx, y - tall + 2, 1, 2, '#f3d27a'); px(c, '#fff1c4', dx, y - tall + 1); }
  } else if (crop === 'dragonfruit') {
    px(c, LINE, 10, y - 14, 5, 15); px(c, '#4f8f58', 11, y - 13, 3, 13);
    for (const [dx, dy, h] of [[4, -13, 7], [8, -18, 6], [14, -18, 6], [18, -13, 7]]) { px(c, LINE, dx - 1, y + dy - 1, 4, h + 2); px(c, LEAF, dx, y + dy, 2, h); px(c, LEAF_LIGHT, dx, y + dy, 1, h - 1); }
    if (stage === RIPE) for (const [dx, dy] of [[0, -11], [15, -11], [8, -26]]) c.drawImage(icon('dragonfruit'), 0, 0, 17, 17, dx, y + dy, 9, 9);
    else for (const [dx, dy] of [[4, -7], [18, -7], [11, -19]]) px(c, '#fffaf4', dx, y + dy, 2, 2);
  } else if (crop === 'goldlotus') {
    blob(c, 12, y - 2, 11, 3, '#6aa9c9'); px(c, '#a9d5de', 5, y - 4, 6, 1);
    blobs(c, [[6, y - 2, 4, 1, LEAF], [18, y - 1, 4, 1, LEAF_LIGHT]]); px(c, LINE, 11, y - 10, 3, 9); px(c, LEAF, 12, y - 10, 1, 8);
    if (stage === RIPE) c.drawImage(icon('goldlotus'), 0, 0, 17, 13, 4, y - 21, 17, 13);
    else blobs(c, [[12, y - 11, 2, 3, '#efc04a']]);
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
