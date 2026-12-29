import { px, type Ctx } from './art';
import { LINE, blob } from './critters';
import { CALM, shadow, sprite } from './kit';

const cambodia = () => sprite(34, 24, (c) => {
  px(c, LINE, 0, 0, 34, 24); px(c, '#032ea1', 1, 1, 32, 22); px(c, '#e00025', 1, 6, 32, 12);
  const parts = [[16, 7, 2, 3], [15, 9, 4, 5], [10, 9, 2, 2], [9, 11, 4, 3], [22, 9, 2, 2], [21, 11, 4, 3], [8, 13, 18, 2], [6, 15, 22, 2]];
  for (const [x, y, w, h] of parts) px(c, LINE, x - 1, y - 1, w + 2, h + 2);
  for (const [x, y, w, h] of parts) px(c, '#fff', x, y, w, h);
  for (const x of [10, 16, 22]) px(c, LINE, x, 12, 2, 2);
  px(c, '#b9bccb', 8, 15, 8, 1); px(c, '#b9bccb', 18, 15, 8, 1);
});

let cloth: HTMLCanvasElement | undefined;
export function drawFlag(c: Ctx, x: number, foot: number, t: number, way: 1 | -1 = 1) {
  cloth ??= cambodia();
  const { width, height } = cloth;
  shadow(c, x - 7, foot, 14);
  px(c, LINE, x - 2, foot - 56, 4, 56); px(c, '#fffaf0', x - 1, foot - 55, 2, 54);
  blob(c, x, foot - 57, 3, 3, LINE); blob(c, x, foot - 57, 2, 2, '#efc04a');
  for (let i = 0; i < width; i += 2) {
    const lift = CALM.matches ? 0 : Math.round(Math.sin(t * 3 - i / 7) * (i / width) * 2);
    c.drawImage(cloth, way > 0 ? i : width - 2 - i, 0, 2, height, way > 0 ? x + 2 + i : x - 4 - i, foot - 53 + lift, 2, height);
  }
}
