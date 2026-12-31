import { pixelText, px, textWidth, type Ctx } from './art';
import { LINE } from './critters';
import type { Snap } from './figures';
import { EMOTES } from './wear';
import type { Emote } from './wire';

const PAPER = '#fffaf0';

export function drawWords(ctx: Ctx, text: string, x: number, y: number, snap: Snap) {
  const half = Math.ceil(textWidth(text) / 2) + 5;
  const [cx, cy] = [snap(x), snap(y)];
  px(ctx, LINE, cx - half, cy - 1, half * 2, 15);
  px(ctx, LINE, cx - half + 1, cy - 2, half * 2 - 2, 17);
  px(ctx, PAPER, cx - half + 1, cy - 1, half * 2 - 2, 15);
  px(ctx, LINE, cx - 1, cy + 14, 3, 3);
  pixelText(ctx, text, cx, cy + 3, '#7a1f45');
}

export function drawBubble(ctx: Ctx, what: Emote, x: number, y: number, snap: Snap) {
  ctx.save();
  ctx.translate(snap(x), snap(y));
  px(ctx, LINE, -7, -7, 15, 12);
  px(ctx, LINE, -6, -8, 13, 14);
  px(ctx, PAPER, -6, -7, 13, 12);
  px(ctx, LINE, -1, 6, 3, 2);
  EMOTES[what]?.(ctx, 0, 0);
  ctx.restore();
}

export function drawSnore(ctx: Ctx, x: number, y: number, time: number) {
  for (let i = 0; i < 3; i++) {
    const k = (time + i / 3) % 1;
    const [zx, zy] = [Math.round(x + k * 10), Math.round(y - k * 18)];
    const size = 3 + i;
    px(ctx, PAPER, zx, zy, size, 1);
    px(ctx, PAPER, zx, zy + size - 1, size, 1);
    for (let j = 1; j < size - 1; j++) px(ctx, PAPER, zx + size - 1 - j, zy + j);
  }
}

// Marks the plot she is about to work on.
export function drawCorners(ctx: Ctx, x: number, y: number, time: number) {
  const r = 8 + (Math.sin(time * 6) > 0 ? 0 : 1);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const [cx, cy] = [x + (sx < 0 ? -r : r - 5), y + (sy < 0 ? -r : r - 5)];
    px(ctx, PAPER, cx, sy < 0 ? cy : cy + 3, 5, 2);
    px(ctx, PAPER, sx < 0 ? cx : cx + 3, cy, 2, 5);
  }
}
