import { VISITOR, drawPerson, px, type Dir } from './art';
import { T, buildGarden, buildInside, loadPixels, type MuseumData, type Spot, type World } from './world';

const SPEED = 82;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export interface Hooks {
  near?(spot: Spot | null): void;
  open?(spot: Spot): void;
  room?(title: string): void;
  moved?(): void;
}

const readData = (): MuseumData => JSON.parse(document.getElementById('museum-data')!.textContent!);

class Game {
  private ctx: CanvasRenderingContext2D;
  private x = 0;
  private y = 0;
  private dir: Dir = 'up';
  private walked = 0;
  private walking = false;
  private path: [number, number][] = [];
  private goal: Spot | null = null;
  private near: Spot | null = null;
  private zone = '';
  private leaving = false;
  private iris = 1;
  private irisTo = 1;
  private afterIris: (() => void) | null = null;
  private last = 0;
  private time = 0;
  private frame = 0;
  private scale = 2;
  keys = new Set<Dir>();
  paused = false;
  seen = new Set<string>();

  constructor(private canvas: HTMLCanvasElement, private world: World, private hooks: Hooks = {}, private zoom = 1) {
    this.ctx = canvas.getContext('2d')!;
    [this.x, this.y] = world.start;
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    this.resize();
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    if (!w || !h) return;
    this.scale = Math.max(2, Math.min(8, Math.round(Math.min(w / 330, h / 205) * this.zoom * (this.world.name === 'garden' ? 0.76 : 1))));
    this.canvas.width = Math.ceil(w / this.scale);
    this.canvas.height = Math.ceil(h / this.scale);
    this.canvas.style.width = `${this.canvas.width * this.scale}px`;
    this.canvas.style.height = `${this.canvas.height * this.scale}px`;
    this.canvas.style.maxWidth = 'none';
    this.render();
  }

  start() {
    if (this.frame) return;
    this.last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.time += dt;
      this.update(dt);
      this.render();
      this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  enter(world: World, at?: [number, number], dir: Dir = 'up') {
    const swap = () => {
      this.world = world;
      [this.x, this.y] = at ?? world.start;
      this.resize();
      this.dir = dir;
      this.path = [];
      this.goal = null;
      this.zone = '';
      this.leaving = false;
    };
    if (calm.matches) return swap();
    this.irisTo = 0;
    this.afterIris = () => { swap(); this.irisTo = 1; };
  }

  onExit: (() => void) | null = null;

  private free(x: number, y: number) {
    const { cols, rows, solid } = this.world;
    const cx = Math.floor(x / T);
    const cy = Math.floor(y / T);
    return cx >= 0 && cy >= 0 && cx < cols && cy < rows && !solid[cy * cols + cx];
  }

  private fits(x: number, y: number) {
    return this.free(x - 5, y) && this.free(x + 5, y) && this.free(x - 5, y - 4) && this.free(x + 5, y - 4);
  }

  get idle() { return !this.walking && !this.path.length; }

  act() {
    if (this.near && !this.paused && !this.leaving) this.hooks.open?.(this.near);
  }

  tap(clientX: number, clientY: number) {
    if (this.paused || this.leaving) return;
    const box = this.canvas.getBoundingClientRect();
    const [camX, camY] = this.camera();
    const x = (clientX - box.left) / this.scale + camX;
    const y = (clientY - box.top) / this.scale + camY;
    const spot = this.world.spots.find(({ hit: [hx, hy, hw, hh] }) => x >= hx - 3 && x <= hx + hw + 3 && y >= hy - 3 && y <= hy + hh + 8);
    if (spot) this.goTo(spot);
    else this.route(x, y);
    this.hooks.moved?.();
  }

  goTo(spot: Spot) {
    this.route(spot.x, spot.y);
    this.goal = spot;
  }

  private route(tx: number, ty: number) {
    this.goal = null;
    const { cols, rows, solid } = this.world;
    const from = Math.floor((this.y - 2) / T) * cols + Math.floor(this.x / T);
    const cx = Math.max(0, Math.min(cols - 1, Math.floor(tx / T)));
    const cy = Math.max(0, Math.min(rows - 1, Math.floor((ty - 2) / T)));
    const came = new Int32Array(cols * rows).fill(-1);
    came[from] = from;
    const queue = [from];
    let best = from;
    let least = Infinity;
    for (let q = 0; q < queue.length; q++) {
      const at = queue[q];
      const ax = at % cols;
      const ay = (at - ax) / cols;
      const dist = (ax - cx) ** 2 + (ay - cy) ** 2;
      if (dist < least) { least = dist; best = at; }
      if (!dist) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = ax + dx;
        const ny = ay + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const next = ny * cols + nx;
        if (solid[next] || came[next] >= 0) continue;
        if (dx && dy && (solid[ay * cols + nx] || solid[ny * cols + ax])) continue;
        came[next] = at;
        queue.push(next);
      }
    }
    const steps: [number, number][] = [];
    for (let at = best; at !== from; at = came[at]) steps.unshift([(at % cols) * T + 8, Math.floor(at / cols) * T + 11]);
    if (!least && this.fits(tx, ty)) {
      if (steps.length) steps[steps.length - 1] = [tx, ty];
      else steps.push([tx, ty]);
    }
    this.path = steps;
  }

  private step(dx: number, dy: number, dt: number) {
    const move = SPEED * dt;
    this.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    this.walked += move;
    return move;
  }

  private update(dt: number) {
    if (this.iris !== this.irisTo) {
      const next = this.iris + Math.sign(this.irisTo - this.iris) * dt * 2.4;
      this.iris = Math.max(0, Math.min(1, next));
      if (this.iris === 0) { this.afterIris?.(); this.afterIris = null; }
      if (this.irisTo === 0) return;
    }
    this.walking = false;
    if (this.paused || this.leaving) return;

    let dx = Number(this.keys.has('right')) - Number(this.keys.has('left'));
    let dy = Number(this.keys.has('down')) - Number(this.keys.has('up'));
    if (dx || dy) {
      this.path = [];
      this.goal = null;
      const len = Math.hypot(dx, dy);
      const move = this.step(dx, dy, dt);
      const nx = this.x + (dx / len) * move;
      const ny = this.y + (dy / len) * move;
      if (dx && this.fits(nx, this.y)) { this.x = nx; this.walking = true; }
      if (dy && this.fits(this.x, ny)) { this.y = ny; this.walking = true; }
      this.hooks.moved?.();
    } else if (this.path.length) {
      const [tx, ty] = this.path[0];
      dx = tx - this.x;
      dy = ty - this.y;
      const dist = Math.hypot(dx, dy);
      const move = dist > 0.01 ? this.step(dx, dy, dt) : SPEED;
      if (dist <= move) { [this.x, this.y] = [tx, ty]; this.path.shift(); }
      else { this.x += (dx / dist) * move; this.y += (dy / dist) * move; }
      this.walking = true;
      if (!this.path.length && this.goal) {
        const spot = this.goal;
        this.goal = null;
        this.dir = Math.abs(spot.marker[0] - this.x) > 12 ? (spot.marker[0] < this.x ? 'left' : 'right') : 'up';
        this.setNear(spot);
        this.hooks.open?.(spot);
      }
    }

    let near: Spot | null = null;
    let least = 24;
    for (const spot of this.world.spots) {
      const dist = Math.hypot(spot.x - this.x, (spot.y - this.y) * 1.1);
      if (dist < least) { least = dist; near = spot; }
    }
    this.setNear(near);

    const zone = this.world.zones.find((z, i, all) => this.y >= z.y && (!all[i + 1] || this.y < all[i + 1].y));
    if (zone && zone.title !== this.zone) { this.zone = zone.title; this.hooks.room?.(zone.title); }

    if (this.world.exits.some((e) => this.x > e.x && this.x < e.x + e.w && this.y > e.y && this.y < e.y + e.h)) {
      this.leaving = true;
      this.onExit?.();
    }
  }

  private setNear(spot: Spot | null) {
    if (spot === this.near) return;
    this.near = spot;
    this.hooks.near?.(spot);
  }

  private camera(): [number, number] {
    const { width: w, height: h } = this.canvas;
    const along = (at: number, view: number, size: number) =>
      size <= view ? (size - view) / 2 : Math.max(0, Math.min(size - view, at - view / 2));
    return [Math.round(along(this.x, w, this.world.cols * T)), Math.round(along(this.y - (this.world.name === 'garden' ? 48 : 20), h, this.world.rows * T))];
  }

  render() {
    const { ctx, world, canvas, time } = this;
    const [cx, cy] = this.camera();
    px(ctx, world.name === 'garden' ? '#4f883e' : '#140d18', 0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(-cx, -cy);
    ctx.drawImage(world.base, 0, 0);
    const pose = this.walking ? Math.floor(this.walked / 7) % 4 : 0;
    const all = [...world.things, { y: this.y, draw: () => drawPerson(ctx, VISITOR, this.x, this.y, this.dir, pose) }];
    all.sort((a, b) => a.y - b.y).forEach((t) => t.draw(ctx, time));
    if (world.tint) px(ctx, world.tint, cx, cy, canvas.width, canvas.height);
    world.over.forEach((draw) => draw(ctx, time));
    if (this.near) {
      const [mx, my] = this.near.marker;
      const y = Math.round(my - 8 + (Math.sin(time * 5) > 0 ? 1 : 0));
      px(ctx, '#2c1a22', mx - 6, y - 7, 13, 12);
      px(ctx, '#fffdf4', mx - 5, y - 6, 11, 10);
      px(ctx, '#2c1a22', mx - 1, y + 5, 3, 2);
      px(ctx, '#d92262', mx - 1, y - 5, 3, 5);
      px(ctx, '#d92262', mx - 1, y + 1, 3, 2);
    }
    ctx.restore();
    if (this.iris < 1) {
      const r = this.iris * Math.hypot(canvas.width, canvas.height) * 0.6;
      ctx.fillStyle = '#140d18';
      ctx.beginPath();
      ctx.rect(0, 0, canvas.width, canvas.height);
      ctx.arc(this.x - cx, this.y - cy - 12, Math.max(0, r), 0, 7, true);
      ctx.fill('evenodd');
    }
  }

  spotFor(id: string) { return this.world.spots.find((s) => s.piece?.id === id); }
  get spots() { return this.world.spots; }
}

export async function startPreview(canvas: HTMLCanvasElement) {
  const data = readData();
  const inside = buildInside(data, await loadPixels(data.pieces));
  const pictures = inside.spots.filter((s) => s.piece);
  if (pictures.length) inside.start = [pictures[pictures.length - 1].x, pictures[pictures.length - 1].y + 30];
  const game = new Game(canvas, inside, {}, 1.25);
  if (calm.matches || !pictures.length) return game.render();

  let turn = pictures.length - 1;
  let rest = 0;
  setInterval(() => {
    if (!game.idle || !visible) return;
    if (rest++ < 5) return;
    rest = 0;
    turn = (turn + pictures.length - 1) % pictures.length;
    game.goTo(pictures[turn]);
  }, 500);
  let visible = false;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) game.start();
    else game.stop();
  }).observe(canvas);
}

export async function startMuseum(canvas: HTMLCanvasElement, hooks: Hooks, at: string | null) {
  const data = readData();
  const inside = buildInside(data, await loadPixels(data.pieces));
  const garden = buildGarden(data);
  const wanted = inside.spots.find((s) => s.piece?.id === at);
  if (wanted) inside.start = [wanted.x, wanted.y];
  const game = new Game(canvas, wanted ? inside : garden, hooks);
  const doorstep: [number, number] = [inside.cols * 8, inside.rows * T - 22];
  let indoors = Boolean(wanted);
  game.onExit = () => {
    indoors = !indoors;
    if (indoors) game.enter(inside, doorstep, 'up');
    else game.enter(garden, [(garden.cols * T) / 2, 12.4 * T], 'down');
  };
  game.start();
  return { game, total: data.pieces.length };
}
