import { px, sheet } from './art';
import { DRAW, INKS } from './wire';

const made = new Map<string, HTMLCanvasElement>();
export function drawSketch(ink: string) {
  const known = made.get(ink);
  if (known) return known;
  const [canvas, ctx] = sheet(DRAW.w, DRAW.h);
  for (let i = 0; i < ink.length; i++) px(ctx, INKS[parseInt(ink[i], 16)], i % DRAW.w, Math.floor(i / DRAW.w));
  if (made.size > 120) made.clear();
  made.set(ink, canvas);
  return canvas;
}
