import { ease } from './art';
import { T, outdoors, type World } from './kit';
import { Pace } from './pace';
import type { Point } from './walk';

const LOOK_UP: Partial<Record<World['name'], number>> = { garden: 48, farm: 48, dock: 80, gallery: 80 };

const along = (at: number, view: number, size: number) => (size <= view ? (size - view) / 2 : Math.max(0, Math.min(size - view, at - view / 2)));

export class Camera {
  // One pixel of the art covers `scale` pixels of the screen and is drawn with `grain` of them. Slow computers draw fewer.
  scale = 2;
  grain = 2;
  private at: Point | null = null;
  private pace = new Pace();

  constructor(private canvas: HTMLCanvasElement, private target: { x: number; y: number; world: World }, private zoom: number) {}

  snap = (v: number) => Math.round(v * this.grain) / this.grain;

  resize() {
    const { canvas } = this;
    const { clientWidth: w, clientHeight: h } = canvas.parentElement!;
    if (!w || !h) return false;
    this.scale = Math.max(2, Math.min(8, Math.round(Math.min(w / 330, h / 205) * this.zoom * 0.84)));
    this.grain = this.pace.grain(this.scale);
    canvas.width = Math.ceil((w * this.grain) / this.scale);
    canvas.height = Math.ceil((h * this.grain) / this.scale);
    canvas.style.width = `${(canvas.width * this.scale) / this.grain}px`;
    canvas.style.height = `${(canvas.height * this.scale) / this.grain}px`;
    canvas.style.maxWidth = 'none';
    this.cut();
    return true;
  }

  // True when the picture has to change size to keep up.
  slow(seconds: number) { return this.pace.slow(seconds, this.scale); }

  // The next picture jumps straight to her.
  cut() { this.at = null; }

  private follow(): Point {
    const { x, y, world } = this.target;
    return [
      along(x, this.canvas.width / this.grain, world.cols * T),
      along(y - (LOOK_UP[world.name] ?? 20), this.canvas.height / this.grain, world.rows * T),
    ];
  }

  corner(): Point {
    this.at ??= this.follow();
    return [this.snap(this.at[0]), this.snap(this.at[1])];
  }

  pan(dt: number, held: boolean) {
    const [tx, ty] = this.follow();
    if (!this.at) { this.at = [tx, ty]; return; }
    if (held) return;
    const pull = 1 - Math.exp(-dt * 13);
    this.at = [this.at[0] + (tx - this.at[0]) * pull, this.at[1] + (ty - this.at[1]) * pull];
  }

  toWorld(clientX: number, clientY: number): Point {
    const box = this.canvas.getBoundingClientRect();
    const [x, y] = this.corner();
    return [(clientX - box.left) / this.scale + x, (clientY - box.top) / this.scale + y];
  }

  // Closes to a small circle around her on the way through a door. `open` runs from 0 to 1.
  curtain(open: number | null) {
    const { canvas, scale } = this;
    const view = canvas.parentElement!;
    if (open === null) {
      if (canvas.style.clipPath) { canvas.style.clipPath = ''; view.style.background = ''; }
      return;
    }
    const [cx, cy] = this.corner();
    const x = (this.target.x - cx) * scale;
    const y = (this.target.y - cy - 12) * scale;
    const [w, h] = [canvas.width, canvas.height].map((n) => (n * scale) / this.grain);
    const r = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) * ease(open);
    const ring = Math.min(r * 0.35, 26);
    canvas.style.clipPath = `circle(${r}px at ${x}px ${y}px)`;
    view.style.background = `radial-gradient(circle at ${x}px ${y}px, #f392a4 ${r + ring}px, #f4df93 ${r + ring + 1}px ${r + ring * 2}px, #71a677 ${r + ring * 2 + 1}px)`;
  }
}
