import { px, sheet, type Ctx, type Dir } from './art';
import { LINE, bigEye, blob, blobs } from './critters';

export type Who = 'Mina' | 'Grace' | 'Theo' | 'Wren';
export type Friend = 'Posy' | 'Juno' | 'Suki';
type Folk = Who | Friend;
export type Mood = 'sad' | 'glad';
interface Look { skin: string; hair: string; light: string; top: string; trim: string; skirt?: string; legs: string; shoes: string; eye: string; cheek: string }

const LOOKS: Record<Folk, Look> = {
  Mina: { skin: '#d9a07a', hair: '#5a2f33', light: '#8a4a48', top: '#fffaf4', trim: '#4f9a76', skirt: '#4f9a76', legs: '#4d4668', shoes: '#fffaf4', eye: '#4a2c22', cheek: '#e07a72' },
  Grace: { skin: '#f7d6bd', hair: '#d9a45c', light: '#f3cf86', top: '#fff1d6', trim: '#e6c795', skirt: '#7f9bd8', legs: '#f7d6bd', shoes: '#a9744f', eye: '#4b7fa8', cheek: '#f0949c' },
  Theo: { skin: '#efbf98', hair: '#7a4a2e', light: '#a86d45', top: '#7dac80', trim: '#5c8b66', legs: '#6a7396', shoes: '#4d3048', eye: '#6b4a2f', cheek: '#ec9085' },
  Wren: { skin: '#c68a62', hair: '#2b2536', light: '#e58ca2', top: '#4b4a68', trim: '#e58ca2', legs: '#36374f', shoes: '#e8606a', eye: '#3a2620', cheek: '#d96f6a' },
  Posy: { skin: '#fbdcc8', hair: '#c4694a', light: '#e8966c', top: '#b6dfbd', trim: '#fffaf4', skirt: '#8fc99b', legs: '#fbdcc8', shoes: '#c9566f', eye: '#4f7d5c', cheek: '#f39a9c' },
  Juno: { skin: '#e9b992', hair: '#2f2733', light: '#5b4a66', top: '#f9b7c1', trim: '#e8566d', skirt: '#e8849a', legs: '#fffaf4', shoes: '#4d3048', eye: '#4a2c2c', cheek: '#e88a84' },
  Suki: { skin: '#8f5b44', hair: '#3f2622', light: '#74483a', top: '#ffe9a8', trim: '#7f8be0', skirt: '#7f8be0', legs: '#4d4668', shoes: '#fffaf4', eye: '#3a211c', cheek: '#c4605a' },
};
export const FRIEND_SKIN: Record<Friend, string> = { Posy: LOOKS.Posy.skin, Juno: LOOKS.Juno.skin, Suki: LOOKS.Suki.skin };
const cache = new Map<string, HTMLCanvasElement>();

function hairBack(c: Ctx, who: Folk, dir: Dir, { hair, light, trim }: Look) {
  const side = dir === 'left' || dir === 'right';
  const x = side ? 15 : 16;
  if (who === 'Mina') { blobs(c, [[side ? 11 : 16, 3, 5, 4, hair], [x, 14, side ? 9 : 10, 9, hair]]); px(c, light, side ? 9 : 14, 1, 4, 1); px(c, trim, side ? 9 : 13, 7, 7, 2); }
  if (who === 'Grace') { blobs(c, [[x, 14, side ? 9 : 10, 9, hair], ...(side ? [[9, 22, 3, 7, hair]] : [[8, 22, 3, 7, hair], [24, 22, 3, 7, hair]]) as [number, number, number, number, string][]]); for (const y of [20, 24, 28]) { px(c, light, side ? 7 : 6, y, 2, 1); if (!side) px(c, light, 25, y, 2, 1); } }
  if (who === 'Theo') blobs(c, [[x, 14, side ? 9 : 10, 8, hair], [x - 6, 7, 4, 3, hair], [x + 1, 5, 5, 3, hair], [x + 7, 7, 3, 3, hair]]);
  if (who === 'Wren') blobs(c, [[x, 13, side ? 9 : 10, 8, hair], [side ? 9 : 16, 19, side ? 3 : 9, 4, hair]]);
  if (who === 'Posy') { blobs(c, [...(side ? [[9, 5, 4, 4, hair]] : [[7, 6, 4, 4, hair], [25, 6, 4, 4, hair]]) as [number, number, number, number, string][], [x, 14, side ? 9 : 10, 9, hair]]); for (const v of side ? [8] : [6, 24]) px(c, light, v, 3, 3, 1); }
  if (who === 'Juno') blobs(c, [[x, 14, side ? 9 : 10, 9, hair], ...(side ? [[9, 23, 4, 9, hair]] : [[8, 23, 3, 9, hair], [24, 23, 3, 9, hair]]) as [number, number, number, number, string][]]);
  if (who === 'Suki') blobs(c, [[x, 14, side ? 9 : 10, 8, hair], [side ? 8 : 6, 17, 3, 5, hair], ...(side ? [] : [[26, 17, 3, 5, hair]]) as [number, number, number, number, string][]]);
}

function onTop(c: Ctx, who: Folk, side: boolean, { hair, light, trim }: Look) {
  if (who === 'Posy') { if (!side) { blob(c, 11, 10, 5, 2, hair); blob(c, 21, 10, 5, 2, hair); px(c, light, 10, 8, 5); } for (const x of side ? [11] : [9, 21]) px(c, '#f7d154', x, 8, 3, 2); }
  if (who === 'Juno') {
    if (!side) for (const x of [8, 11, 14, 17, 20, 23]) px(c, hair, x, 9, 3, 4);
    px(c, light, side ? 12 : 10, 8, 6);
    const x = side ? 9 : 16;
    px(c, LINE, x - 6, 3, 13, 6); px(c, trim, x - 5, 4, 4, 4); px(c, trim, x + 2, 4, 4, 4); px(c, '#ff8fa3', x - 1, 4, 3, 4);
  }
  if (who === 'Suki') { const x = side ? 14 : 16; blobs(c, [[x, 6, 10, 3, trim]]); px(c, LINE, x, 0, 2, 3); px(c, '#a9b2f2', x - 6, 4, 6, 1); if (!side) for (const v of [9, 13, 19]) blob(c, v, 11, 2, 1, hair); }
}

function person(who: Folk, dir: Dir, step: number, blink: boolean, mood?: Mood): HTMLCanvasElement {
  const key = [who, dir, step, blink, mood].join();
  const known = cache.get(key);
  if (known) return known;
  const [canvas, c] = sheet(33, 42);
  const look = LOOKS[who];
  const { skin, hair, light, top, trim, skirt, legs, shoes, eye, cheek } = look;
  const side = dir === 'left' || dir === 'right';
  if (dir === 'left') { c.translate(33, 0); c.scale(-1, 1); }
  const leg = (x: number, up: number) => blobs(c, [[x, 36 - up, 1, 2, legs], [x, 38 - up, 2, 1, shoes]]);
  if (!side) { leg(13, Number(step === 1)); leg(19, Number(step === 3)); } else if (step % 2) { leg(13, Number(step === 1)); leg(18, Number(step === 3)); } else leg(15, 0);
  c.translate(0, -(step % 2));
  const swing = step === 1 ? 1 : step === 3 ? -1 : 0;
  const body = () => {
    if (side) blobs(c, [[15, 29, 3, 3, top], [15, 33, 4, 2, skirt ?? top], [15 + swing * 2, 31, 1, 2, top]]);
    else blobs(c, [[10, 30 + swing, 1, 3, top], [22, 30 - swing, 1, 3, top], [16, 29, 4, 3, top], [16, 33, 5, 2, skirt ?? top]]);
    const [l, w] = side ? [12, 7] : [12, 9];
    if (who === 'Mina') { px(c, trim, l + 1, 28, w - 2, 7); if (dir !== 'up') { px(c, LINE, l + 2, 32, w - 4, 1); px(c, '#fffaf4', side ? 15 : 16, 30); } }
    if (who === 'Grace') { px(c, trim, 16, 27, 1, 5); if (dir === 'down') px(c, '#efc04a', 16, 28, 1, 2); }
    if (who === 'Theo') for (const y of [29, 32]) px(c, trim, l, y, w, 1);
    if (who === 'Wren') { px(c, trim, l, 34, w, 1); if (dir === 'down') { px(c, '#fffaf4', 15, 27, 3, 5); px(c, '#efd069', 14, 29, 1, 1); } }
  };
  const eyeAt = (x: number, y: number) => {
    if (mood === 'glad') { px(c, LINE, x, y + 3, 1, 1); px(c, LINE, x + 1, y + 2, 2, 1); px(c, LINE, x + 3, y + 3, 1, 1); } else if (blink) px(c, LINE, x, y + 3, 4);
    else bigEye(c, x, y, eye);
    if (mood === 'sad') { px(c, LINE, x + (x < 15 ? 0 : 2), y - 2, 2, 1); px(c, LINE, x + (x < 15 ? 2 : 0), y - 3, 2, 1); }
  };
  if (dir === 'up') {
    body(); hairBack(c, who, dir, look);
    if (who === 'Grace') { blobs(c, [[16, 21, 9, 8, hair]]); for (const x of [11, 16, 21]) px(c, light, x, 18, 1, 8); px(c, '#5f7fc4', 7, 9, 19, 2); }
    px(c, light, 12, 8, 7, 1);
  } else if (side) {
    body(); hairBack(c, who, dir, look);
    blob(c, 19, 18, 5, 6, skin); blob(c, 18, 10, 6, 3, hair);
    if (who !== 'Wren') blob(c, 13, 16, 2, 5, hair);
    if (who === 'Grace') px(c, '#5f7fc4', 9, 8, 12, 2);
    if (who === 'Wren') { px(c, light, 19, 11, 5, 2); px(c, '#efd069', 13, 21, 1, 2); }
    eyeAt(20, 14); px(c, cheek, 17, 21, 3, 2); px(c, '#b8485c', 22, mood === 'sad' ? 23 : 22, 2);
    if (who === 'Theo') { px(c, LINE, 18, 13, 7, 1); px(c, LINE, 18, 20, 7, 1); px(c, LINE, 18, 14, 1, 6); px(c, LINE, 12, 15, 6, 1); }
  } else {
    hairBack(c, who, dir, look); body();
    px(c, skin, 14, 26, 5, 1); px(c, skin, 15, 27, 3, 1);
    if (who === 'Grace') { px(c, hair, 6, 22, 4, 7); px(c, hair, 23, 22, 4, 7); px(c, light, 7, 23, 1, 5); px(c, light, 25, 23, 1, 5); }
    blob(c, 16, 18, 8, 7, skin);
    if (who === 'Mina') { blob(c, 12, 10, 6, 2, hair); blob(c, 22, 10, 4, 2, hair); px(c, light, 9, 8, 5); }
    if (who === 'Grace') { blob(c, 16, 10, 8, 2, hair); for (const x of [9, 13, 17, 21]) px(c, hair, x, 12, 3, 2); px(c, '#5f7fc4', 7, 7, 19, 2); px(c, '#9db8ec', 8, 7, 6, 1); }
    if (who === 'Theo') { for (const [x, y, r] of [[10, 10, 3], [15, 9, 4], [21, 10, 3]]) blob(c, x, y, r, 3, hair); px(c, light, 9, 7, 4); px(c, light, 17, 6, 3); }
    if (who === 'Wren') { blob(c, 13, 10, 7, 3, hair); blob(c, 9, 13, 2, 4, hair); px(c, hair, 23, 11, 2, 7); px(c, light, 8, 11, 2, 7); px(c, light, 10, 9, 3, 3); px(c, '#efd069', 24, 21, 1, 2); }
    eyeAt(10, 15); eyeAt(19, 15);
    px(c, cheek, 9, 21, 3, 2); px(c, cheek, 21, 21, 3, 2);
    if (who === 'Theo') { for (const x of [9, 18]) { px(c, LINE, x, 14, 6, 1); px(c, LINE, x, 21, 6, 1); px(c, LINE, x, 15, 1, 6); px(c, LINE, x + 5, 15, 1, 6); } px(c, LINE, 15, 17, 3, 1); }
    if (mood === 'sad') { px(c, '#b8485c', 15, 24); px(c, '#b8485c', 16, 23); px(c, '#b8485c', 17, 24); } else { px(c, '#b8485c', 15, 23); px(c, '#b8485c', 16, 24); px(c, '#b8485c', 17, 23); }
  }
  if (dir !== 'up') onTop(c, who, side, look);
  cache.set(key, canvas);
  return canvas;
}

export function drawPerson(c: Ctx, who: Folk, x: number, y: number, dir: Dir, { step = 0, blink = false, mood, cut = 42 }: { step?: number; blink?: boolean; mood?: Mood; cut?: number } = {}) {
  if (cut === 42) { c.fillStyle = 'rgb(70 30 70 / .22)'; c.fillRect(x - 8, y - 2, 16, 3); c.fillRect(x - 6, y - 3, 12, 5); }
  c.drawImage(person(who, dir, step, blink, mood), 0, 0, 33, cut, x - 16, y - 40, 33, cut);
}
