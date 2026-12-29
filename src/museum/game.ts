import { px, type Dir } from './art';
import { LINE, drawArtist, drawCritter } from './critters';
import { T, buildGarden, buildInside, loadPixels, type MuseumData, type Spot, type World } from './world';

const SPEED = 86;
const HOP = 20;
const LEASH = 30;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const glide = (t: number) => 1 - (1 - t) ** 3;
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
  private dir: Dir = 'down';
  private walked = 0;
  private walking = false;
  private path: [number, number][] = [];
  private goal: Spot | null = null;
  private near: Spot | null = null;
  private zone = '';
  private leaving = false;
  private passage: { t: number; from: [number, number]; to: [number, number]; enter: () => [number, number]; inside: boolean } | null = null;
  private frog = { x: 0, y: 0, dir: 'down' as Dir, walked: 0, still: 0 };
  private trail: [number, number][] = [];
  private cam: [number, number] | null = null;
  private last = 0;
  private time = 0;
  private frame = 0;
  private scale = 2;
  keys = new Set<Dir>();
  paused = false;
  seen = new Set<string>();

  constructor(private canvas: HTMLCanvasElement, private world: World, private hooks: Hooks = {}, private zoom = 1, at?: [number, number]) {
    this.ctx = canvas.getContext('2d')!;
    [this.x, this.y] = at ?? world.start;
    this.callFrog(-17, 13);
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    this.resize();
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    if (!w || !h) return;
    this.scale = Math.max(2, Math.min(8, Math.round(Math.min(w / 330, h / 205) * this.zoom * (this.world.name === 'garden' ? 0.76 : 1))));
    this.canvas.width = w;
    this.canvas.height = h;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.style.maxWidth = 'none';
    this.cam = null;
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
      this.follows(dt);
      this.pan(dt);
      this.render();
      this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  enter(world: World, through: [number, number], from: [number, number], to: [number, number], dir: Dir) {
    const swap = () => {
      this.world.door.open = 0;
      this.world = world;
      world.door.open = 1;
      this.dir = dir;
      this.path = [];
      this.goal = null;
      this.zone = '';
      this.resize();
      return to;
    };
    this.setNear(null);
    this.path = [];
    if (calm.matches) {
      swap();
      [this.x, this.y] = to;
      this.callFrog(-17, 13);
      this.leaving = false;
      return this.resize();
    }
    this.dir = dir;
    this.passage = {
      t: 0, from: [this.x, this.y], to: through, inside: false,
      enter: () => { [this.x, this.y] = from; const next = swap(); this.callFrog(0, dir === 'up' ? LEASH : -LEASH); return next; },
    };
  }

  private callFrog(dx: number, dy: number) {
    this.frog = { x: this.x + dx, y: this.y + dy, dir: this.dir, walked: 0, still: 0 };
    this.trail = [[this.x, this.y]];
  }

  private follows(dt: number) {
    const { frog, trail } = this;
    const [lx, ly] = trail[trail.length - 1];
    if (Math.hypot(this.x - lx, this.y - ly) > 2) trail.push([this.x, this.y]);
    let slack = -LEASH;
    let from: [number, number] = [frog.x, frog.y];
    for (const at of trail) { slack += Math.hypot(at[0] - from[0], at[1] - from[1]); from = at; }
    let move = Math.min(slack, SPEED * 1.35 * dt);
    if (move > 0.05) {
      frog.still = 0;
      frog.walked += move;
      while (move > 0 && trail.length) {
        const dx = trail[0][0] - frog.x;
        const dy = trail[0][1] - frog.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.5) frog.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
        if (dist > move) { frog.x += (dx / dist) * move; frog.y += (dy / dist) * move; break; }
        [frog.x, frog.y] = trail[0];
        move -= dist;
        if (trail.length === 1) break;
        trail.shift();
      }
      return;
    }
    if (frog.walked % HOP) {
      const next = frog.walked + SPEED * dt;
      frog.walked = Math.floor(next / HOP) > Math.floor(frog.walked / HOP) ? 0 : next;
    }
    frog.still += dt;
    if (frog.still > 0.8) frog.dir = 'down';
  }

  private pass(dt: number) {
    const p = this.passage!;
    p.t = Math.min(1, p.t + dt / (p.inside ? 0.8 : 0.62));
    const step = p.inside ? glide(p.t) : p.t;
    const [x, y] = [this.x, this.y];
    this.x = p.from[0] + (p.to[0] - p.from[0]) * step;
    this.y = p.from[1] + (p.to[1] - p.from[1]) * step;
    this.walked += Math.hypot(this.x - x, this.y - y);
    if (p.t < 1) return;
    if (p.inside) {
      this.passage = null;
      this.leaving = false;
      return;
    }
    const to = p.enter();
    this.passage = { ...p, t: 0, from: [this.x, this.y], to, inside: true };
  }

  private curtain() {
    const view = this.canvas.parentElement!;
    const p = this.passage;
    if (!p) {
      if (this.canvas.style.clipPath) { this.canvas.style.clipPath = ''; view.style.background = ''; }
      return;
    }
    const [cx, cy] = this.camera();
    const x = (this.x - cx) * this.scale;
    const y = (this.y - cy - 12) * this.scale;
    const { width: w, height: h } = this.canvas;
    const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
    const t = p.inside ? p.t : 1 - p.t;
    const r = far * ease(t);
    const ring = Math.min(r * 0.35, 26);
    this.canvas.style.clipPath = `circle(${r}px at ${x}px ${y}px)`;
    view.style.background = `radial-gradient(circle at ${x}px ${y}px, #f392a4 ${r + ring}px, #f4df93 ${r + ring + 1}px ${r + ring * 2}px, #71a677 ${r + ring * 2 + 1}px)`;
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
    const { door } = this.world;
    const close = this.passage || Math.hypot(this.x - door.x, this.y - door.y) < 46;
    door.open += ((close ? 1 : 0) - door.open) * (1 - Math.exp(-dt * 11));
    if (this.passage) return this.pass(dt);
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

    const zone = this.world.zones.find((z) => this.x >= z.x && this.x < z.x + z.w && this.y >= z.y && this.y < z.y + z.h);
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

  private follow(): [number, number] {
    const w = this.canvas.width / this.scale;
    const h = this.canvas.height / this.scale;
    const along = (at: number, view: number, size: number) =>
      size <= view ? (size - view) / 2 : Math.max(0, Math.min(size - view, at - view / 2));
    return [along(this.x, w, this.world.cols * T), along(this.y - (this.world.name === 'garden' ? 48 : 20), h, this.world.rows * T)];
  }

  private snap = (v: number) => Math.round(v * this.scale) / this.scale;

  private camera(): [number, number] {
    this.cam ??= this.follow();
    return [this.snap(this.cam[0]), this.snap(this.cam[1])];
  }

  private pan(dt: number) {
    const [tx, ty] = this.follow();
    if (!this.cam) { this.cam = [tx, ty]; return; }
    const pull = 1 - Math.exp(-dt * 9);
    this.cam = [this.cam[0] + (tx - this.cam[0]) * pull, this.cam[1] + (ty - this.cam[1]) * pull];
  }

  render() {
    const { ctx, world, canvas, time, scale } = this;
    const [cx, cy] = this.camera();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    px(ctx, world.name === 'garden' ? '#9dca86' : '#71a677', 0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, Math.round(-cx * scale), Math.round(-cy * scale));
    ctx.drawImage(world.base, 0, 0);
    const { frog } = this;
    const beat = (frog.walked % HOP) / HOP;
    const lift = calm.matches ? 0 : this.snap(Math.sin(beat * Math.PI) * 8);
    const squash = !beat || calm.matches ? 0 : beat < 0.12 || beat > 0.88 ? -1 : beat < 0.55 ? 1 : 0;
    const step = this.walking || this.passage ? Math.floor(this.walked / 8) % 4 : 0;
    const her = { y: this.y, draw: () => drawArtist(ctx, this.snap(this.x), this.snap(this.y), this.dir, step, time % 4.1 < 0.13) };
    const pet = { y: frog.y, draw: () => drawCritter(ctx, 'frog', this.snap(frog.x), this.snap(frog.y), frog.dir, squash, lift, time % 3.4 < 0.13) };
    [...world.things, her, pet].sort((a, b) => a.y - b.y).forEach((t) => t.draw(ctx, time));
    if (world.tint) px(ctx, world.tint, cx - 1, cy - 1, canvas.width / scale + 2, canvas.height / scale + 2);
    world.over.forEach((draw) => draw(ctx, time));
    if (this.near) {
      const [mx, my] = this.near.marker;
      const y = Math.max(cy + 9, my - 8) + this.snap(Math.sin(time * 4) * 1.5);
      ctx.save();
      ctx.translate(Math.round(mx), y);
      px(ctx, LINE, -7, -7, 15, 12);
      px(ctx, LINE, -6, -8, 13, 14);
      px(ctx, '#fffaf0', -6, -7, 13, 12);
      px(ctx, LINE, -1, 6, 3, 2);
      px(ctx, '#ff7fa3', -3, -4, 3, 3);
      px(ctx, '#ff7fa3', 1, -4, 3, 3);
      px(ctx, '#ff7fa3', -3, -2, 7, 1);
      px(ctx, '#ff7fa3', -2, -1, 5, 1);
      px(ctx, '#ff7fa3', -1, 0, 3, 1);
      px(ctx, '#ff7fa3', 0, 1);
      ctx.restore();
    }
    this.curtain();
  }

  spotFor(id: string) { return this.world.spots.find((s) => s.piece?.id === id); }
  get spots() { return this.world.spots; }
}

export async function startPreview(canvas: HTMLCanvasElement) {
  const data = readData();
  const inside = buildInside(data, await loadPixels(data.pieces));
  const pictures = inside.spots.filter((s) => s.piece);
  const last = pictures[pictures.length - 1];
  if (pictures.length) inside.start = [last.x, last.y + 30];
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
  const game = new Game(canvas, wanted ? inside : garden, hooks, 1, wanted && [wanted.x, wanted.y]);
  const gate = (garden.cols * T) / 2;
  const hall = (inside.cols * T) / 2;
  let indoors = Boolean(wanted);
  game.onExit = () => {
    indoors = !indoors;
    if (indoors) game.enter(inside, [gate, 10.1 * T], [hall, inside.rows * T - 3], inside.start, 'up');
    else game.enter(garden, [hall, inside.rows * T + 4], [gate, 10.3 * T], [gate, 12.7 * T], 'down');
  };
  game.start();
  return { game, total: data.pieces.length };
}
