import { sheet, type Ctx } from './art';

export const DUSK = '#43305a';

export function irisHeart(ctx: Ctx, w: number, h: number, cx: number, cy: number, size: number) {
  ctx.fillStyle = DUSK;
  for (let y = 0; y < h; y++) {
    const v = (cy - y) / size + 0.1;
    let from = 0;
    for (let x = 0; x <= w; x++) {
      const u = (x - cx) / size;
      const r = u * u + v * v - 1;
      if (x < w && (size < 1 || r * r * r - u * u * v * v * v > 0)) continue;
      if (x > from) ctx.fillRect(from, y, x - from, 1);
      from = x + 1;
    }
  }
}

export const reach = (w: number, h: number) => Math.hypot(w, h) * 1.05;

export function closeHeart(x: number, y: number) {
  const s = Math.max(2, Math.round(innerWidth / 260));
  const [canvas, ctx] = sheet(Math.ceil(innerWidth / s), Math.ceil(innerHeight / s));
  const { width: w, height: h } = canvas;
  canvas.className = 'closing';
  canvas.style.cssText = `position:fixed;inset:0;z-index:99;width:${w * s}px;height:${h * s}px;image-rendering:pixelated`;
  document.body.append(canvas);
  const start = performance.now();
  return new Promise<void>((done) => {
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 620);
      ctx.clearRect(0, 0, w, h);
      // It pauses as a small heart on the click, then snaps shut.
      const size = k < 0.62 ? 13 + (reach(w, h) - 13) * (1 - k / 0.62) ** 3 : 13 * (1 + Math.sin(((k - 0.62) / 0.26) * Math.PI) * 0.25) * (k > 0.88 ? (1 - k) / 0.12 : 1);
      irisHeart(ctx, w, h, x / s, y / s, k === 1 ? 0 : size);
      if (k < 1) requestAnimationFrame(step);
      else setTimeout(done, 30);
    };
    requestAnimationFrame(step);
  });
}
