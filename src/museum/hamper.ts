import { sheet, px, type Ctx } from './art';
import { LINE, blobs, drawArtist, drawCritter, type Dress } from './critters';
import { box, shadow, sprite, type Thing } from './kit';
import { drawFrogWear, drawWear } from './wear';
import type { Style } from './wire';

// A stance with this cut means "inside the hamper".
export const HIDING = 1;
export const LEAP = 0.42;
export const FROG_LAG = 0.2;
const WIDE = 48;
const BODY = 21;
const COLORS = ['#f5b3bf', '#b9d8e0', '#fffaf4', '#f7dc8f', '#d9c2f0'];

const PILE = sprite(WIDE, 14, (c) => {
  blobs(c, [[8, 8, 7, 5, COLORS[0]], [20, 6, 8, 5, COLORS[2]], [33, 6, 8, 5, COLORS[1]], [41, 9, 6, 4, COLORS[3]], [14, 11, 8, 4, COLORS[4]], [28, 11, 9, 4, COLORS[0]]]);
  px(c, '#e8606a', 18, 4, 5, 1); px(c, '#e8606a', 18, 7, 5, 1); px(c, '#fffaf4', 31, 4, 2, 2); px(c, '#fffaf4', 35, 6, 2, 2);
});
const TUB = sprite(WIDE, BODY, (c) => {
  box(c, 2, 0, WIDE - 4, BODY, '#dba878');
  for (let y = 7; y < BODY - 3; y += 4) for (let x = 4 + (y % 8 === 7 ? 0 : 3); x < WIDE - 6; x += 6) px(c, '#b98256', x, y, 4, 2);
  box(c, 0, 0, WIDE, 6, '#e8bd8c'); px(c, '#f7d9ae', 1, 1, WIDE - 2, 1);
});

const cloth = (w: number, h: number, paint: (c: Ctx) => void) => { const [canvas, c] = sheet(w, h); paint(c); return canvas; };
export const CLOTHES = COLORS.flatMap((color) => [
  cloth(9, 10, (c) => { px(c, LINE, 2, 0, 5, 7); px(c, LINE, 0, 5, 7, 5); px(c, color, 3, 1, 3, 6); px(c, color, 1, 6, 5, 3); px(c, '#e8606a', 3, 2, 3, 1); }),
  cloth(13, 10, (c) => { px(c, LINE, 0, 0, 13, 5); px(c, LINE, 2, 0, 9, 10); px(c, color, 1, 1, 11, 3); px(c, color, 3, 1, 7, 8); px(c, LINE, 5, 0, 3, 2); }),
]);

const under = (c: Ctx, x: number, y: number, t: number) => {
  const stir = Math.round(Math.sin(t * 2.6));
  c.drawImage(PILE, Math.round(x - WIDE / 2) + stir, Math.round(y - BODY - 9));
};
const front = (c: Ctx, x: number, y: number) => c.drawImage(TUB, Math.round(x - WIDE / 2), y - BODY);

export const hamper = (x: number, y: number): Thing => ({
  y,
  draw(c) { shadow(c, x - WIDE / 2, y, WIDE); under(c, x, y, 0); front(c, x, y); },
});

const arc = (k: number, high: number) => Math.sin(k * Math.PI) * high;

// "since" counts from the moment she jumps in.
export function drawHiding(c: Ctx, x: number, y: number, since: number, style: Style, dress: Dress, time: number, still: boolean) {
  const t = still ? 9 : since;
  const top = y - BODY - 3;
  const her = Math.min(1, t / LEAP);
  const pet = Math.max(0, Math.min(1, (t - FROG_LAG) / LEAP));
  const kind = style.wear.includes('goldfrog') ? 'goldfrog' : 'frog';
  const inside = (paint: () => void) => { c.save(); c.beginPath(); c.rect(x - 40, top - 60, 80, 62); c.clip(); paint(); c.restore(); };
  const rise = (from: number, dip: number) => {
    const up = Math.max(0, Math.min(1, (t - from) / 0.28));
    const spring = up < 1 ? up * (2.2 - 1.2 * up) : 1;
    const duck = still ? 0 : Math.max(0, Math.sin(time * 0.9 + dip) - 0.86) * 7;
    return Math.max(0, spring - Math.min(1, duck));
  };
  if (her === 1) {
    const show = Math.round(24 * rise(LEAP + 0.45, 0));
    if (show) inside(() => {
      const [hx, hy] = [x - 9, top + 2 + 40 - show];
      const blink = time % 3.1 < 0.14;
      drawArtist(c, hx, hy, 'down', 0, blink, dress, 27);
      c.save(); c.translate(hx, hy); drawWear(c, style.wear.filter((id) => id !== 'balloon'), 'down', 0, 27, time, 'front'); c.restore();
      c.drawImage(CLOTHES[3], hx - 9, hy - 40);
    });
  }
  if (pet === 1) {
    const show = Math.round(19 * rise(FROG_LAG + LEAP + 0.6, 2.4));
    if (show) inside(() => {
      const [fx, fy] = [x + 13, top + 2 + 24 - show];
      drawCritter(c, kind, fx, fy, 'down', 0, 0, (time + 1) % 2.7 < 0.14);
      drawFrogWear(c, style.wear, fx, fy - 20);
      c.drawImage(CLOTHES[0], fx - 3, fy - 28);
    });
  }
  const jolt = [LEAP, LEAP + FROG_LAG].reduce((sum, at) => sum + (t > at && t < at + 0.25 ? Math.sin(((t - at) / 0.25) * Math.PI) * 3 : 0), 0);
  under(c, x, y + 5 - jolt, t < 1.4 ? time * 8 : time);
  front(c, x, y);
  if (her < 1) drawArtist(c, x - 9 * her, y + 24 - her * 34 - arc(her, 34), her < 0.5 ? 'up' : 'down', 1, false, dress);
  if (pet < 1) drawCritter(c, kind, x + 20 - 7 * pet, y + 22 - pet * 36 - arc(pet, 26), pet < 0.5 ? 'up' : 'down', pet ? 1 : 0);
}
