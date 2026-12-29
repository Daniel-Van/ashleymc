import { pixelText, px, type Dir } from './art';
import { LINE, drawArtist, drawCritter } from './critters';
import { Crowd, HOP, LEASH, SWING, followPet, newPet, type Body, type Said, type Swing } from './crowd';
import type { Chore } from './garden';
import { buildHome } from './home';
import { icon } from './items';
import { T, loadPixels, type MuseumData, type Panel, type Player, type Pose, type Spot, type Thing, type World } from './kit';
import { DRESSES, ITEMS, Life } from './life';
import { Link, myLook } from './link';
import { play } from './sound';
import type { Emote, Stance, Style } from './wire';
import { buildYard } from './yard';

const SPEED = 98;
const REACH = 27;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const glide = (t: number) => 1 - (1 - t) ** 3;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const AHEAD: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export interface Hooks {
  offer?(label: string | null): void;
  open?(spot: Spot): void;
  room?(title: string): void;
  moved?(): void;
  tell?(text: string): void;
  panel?(name: Panel): void;
  day?(): void;
  did?(what: string): void;
  company?(others: number, live: boolean): void;
}

interface Offer { label: string; marker: [number, number]; run(): void; cell?: string; kind?: string }
type Burst = Parameters<Player['burst']>[0];
const TOOLS: Partial<Record<Chore, string>> = { dig: 'hoe', water: 'can' };
const PUFFS: Record<Chore, Burst> = { dig: 'dirt', plant: 'dirt', water: 'water', pick: 'leaf' };
const SPARKS: Record<Burst, { colors: string[]; up: number; fall: number; size: number }> = {
  dirt: { colors: ['#a57352', '#c99f75', '#8d5f45'], up: 60, fall: 260, size: 2 },
  water: { colors: ['#b6e3e2', '#8acad2', '#e2f5f5'], up: 55, fall: 240, size: 2 },
  leaf: { colors: ['#86bc7c', '#b6dd90', '#669e70'], up: 20, fall: 70, size: 3 },
  heart: { colors: ['#ff7fa3', '#f9b7c1'], up: 26, fall: -10, size: 0 },
  spark: { colors: ['#fff1ab', '#ffffff', '#f9c8d1'], up: 45, fall: 60, size: 2 },
  bubble: { colors: ['#ffffff', '#d5f0ee'], up: 22, fall: -20, size: 3 },
};

const readData = (): MuseumData => JSON.parse(document.getElementById('museum-data')!.textContent!);

class Game implements Player {
  private ctx: CanvasRenderingContext2D;
  private x = 0;
  private y = 0;
  private dir: Dir = 'down';
  private walked = 0;
  private walking = false;
  private path: [number, number][] = [];
  private goal: Spot | null = null;
  private offered: Offer | null = null;
  private pose: Pose | null = null;
  private night: { t: number; slept: boolean } | null = null;
  private swing: Swing | null = null;
  private said: Said | null = null;
  private look = 0;
  private link: Link | null = null;
  private crowd = new Crowd();
  private pending = new Map<string, number>();
  private pops: { item: string; from: [number, number]; t: number }[] = [];
  private bits: { x: number; y: number; vx: number; vy: number; fall: number; t: number; color: string; size: number }[] = [];
  private queue: string[] = [];
  private chore = '';
  private aim = '';
  private zoomies = 0;
  private hop = 0;
  private pointer: { x: number; y: number; since: number; chore: boolean; moved: boolean } | null = null;
  holding = false;
  private zone = '';
  private leaving = false;
  private passage: { t: number; from: [number, number]; to: [number, number]; enter: () => [number, number]; inside: boolean } | null = null;
  private frog = newPet(0, 0, 'down');
  private cam: [number, number] | null = null;
  private last = 0;
  private time = 0;
  private frame = 0;
  private scale = 2;
  keys = new Set<Dir>();
  paused = false;
  seen = new Set<string>();

  constructor(private canvas: HTMLCanvasElement, private world: World, readonly life: Life, private hooks: Hooks = {}, private zoom = 1, at?: [number, number]) {
    this.ctx = canvas.getContext('2d')!;
    [this.x, this.y] = at ?? world.start;
    this.callFrog(-17, 13);
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    this.resize();
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    if (!w || !h) return;
    this.scale = Math.max(2, Math.min(8, Math.round(Math.min(w / 330, h / 205) * this.zoom * 0.84)));
    this.canvas.width = w;
    this.canvas.height = h;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.style.maxWidth = 'none';
    this.cam = null;
    this.render();
  }

  get at() { return { x: this.x, y: this.y }; }
  get place() { return this.world.name; }

  start() {
    if (this.frame) return;
    this.last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.life.tickShared();
      this.last = now;
      this.time += dt;
      if (!this.paused) this.life.tick(dt);
      this.update(dt);
      this.fly(dt);
      followPet(this.frog, this.x, this.y, SPEED, this.zoomies > 0 ? 2 : 1.35, dt);
      this.crowd.update(dt, now / 1000, SPEED);
      this.link?.stand(this.stance());
      this.link?.dress(this.style);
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
    this.setOffer(null);
    this.path = [];
    this.queue = [];
    play('door');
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
    this.frog = newPet(this.x, this.y, this.dir, dx, dy);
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

  private setPose(pose: Pose | null) {
    if (!pose && this.pose) [this.x, this.y] = this.pose.off;
    this.pose = pose;
    this.path = [];
    this.goal = null;
    this.queue = [];
    if (pose) { this.x = pose.x; this.y = pose.y; this.dir = pose.dir; }
  }

  private taken({ x, y }: Pose) {
    const taken = this.crowd.in(this.place).some((g) => g.seated && Math.hypot(g.x - x, g.y - y) < 4);
    if (taken) this.tell('Taken');
    return taken;
  }
  rest(pose: Pose) { if (this.taken(pose)) return; this.setPose(pose); this.hooks.did?.(this.world.zones.length ? 'rest' : 'rest_outside'); }
  sleep(pose: Pose) { if (this.taken(pose)) return; this.setPose(pose); this.night = { t: 0, slept: false }; play('soft'); }
  panel(name: Panel) { this.hooks.panel?.(name); }
  tell(text: string) { this.hooks.tell?.(text); }
  pop(item: string, from: [number, number]) { this.pops.push({ item, from, t: 0 }); }
  burst(kind: Burst, x: number, y: number, n = 6) {
    if (calm.matches && kind !== 'heart') return;
    const { colors, up, fall, size } = SPARKS[kind];
    for (let i = 0; i < n; i++) this.bits.push({ x: x + (Math.random() - 0.5) * 12, y: y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 50, vy: -up * (0.5 + Math.random() * 0.7), fall, t: 0, color: colors[i % colors.length], size });
  }

  private fly(dt: number) {
    for (const pop of this.pops) pop.t += dt;
    this.pops = this.pops.filter((p) => p.t < 1);
    for (const b of this.bits) { b.t += dt; b.vy += b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    this.bits = this.bits.filter((b) => b.t < 0.75);
    this.hop = Math.max(0, this.hop - dt);
    this.zoomies = Math.max(0, this.zoomies - dt);
    if (this.swing && (this.swing.t += dt) > SWING) this.swing = null;
    if (this.said && (this.said.t += dt) > 2.4) this.said = null;
    if (!this.night) return;
    this.night.t += dt;
    if (this.night.t > 1.5 && !this.night.slept) { this.night.slept = true; this.life.sleep(); }
    if (this.night.t > 3) { this.night = null; this.setPose(null); play('morning'); this.hooks.day?.(); }
  }

  petFrog() {
    this.hop = 0.5;
    this.frog.dir = 'down';
    this.burst('heart', this.frog.x, this.frog.y - 26, 5);
    play('soft');
    this.hooks.did?.('pet_frog');
  }

  act() {
    if (this.paused || this.leaving || this.night || this.swing) return;
    this.offered?.run();
  }

  private use(spot: Spot) {
    if (spot.use) { spot.use(this); this.hooks.did?.(typeof spot.label === 'string' ? spot.label : spot.label()); }
    else this.hooks.open?.(spot);
  }

  private cellAt(x: number, y: number) {
    const soil = this.world.soil;
    const cx = Math.floor(x / T);
    const cy = Math.floor(y / T);
    return soil && cx >= soil.cx && cy >= soil.cy && cx < soil.cx + soil.w && cy < soil.cy + soil.h ? `${cx},${cy}` : '';
  }

  private middle(cell: string): [number, number] {
    const [cx, cy] = cell.split(',').map(Number);
    return [cx * T + 8, cy * T + 8];
  }

  private toil(cell: string) {
    const job = this.life.job(cell);
    if (!job) return;
    if (job.kind === 'dry') { this.queue = []; play('no'); this.tell('Fill the can at the pond'); return; }
    const [x, y] = this.middle(cell);
    const [dx, dy] = [x - this.x, y - this.y + 4];
    if (Math.hypot(dx, dy) > 7) this.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    const crop = this.life.work(cell);
    this.chore = job.kind;
    this.swing = { t: 0, tool: TOOLS[job.kind] ?? '', dir: this.dir };
    play(job.kind);
    this.burst(PUFFS[job.kind], x, y, job.kind === 'plant' ? 3 : 7);
    if (crop) this.pop(crop, [x, y - 8]);
    this.hooks.did?.(job.kind);
  }

  private eat() {
    const food = this.life.s.held;
    if (ITEMS[food].kind !== 'food' || !this.life.take(food)) return;
    this.zoomies = 45;
    this.burst('heart', this.x, this.y - 40, 6);
    this.tell('Yum. Quick feet!');
    play('eat');
    this.hooks.did?.('eat');
  }

  private world2d(clientX: number, clientY: number): [number, number] {
    const box = this.canvas.getBoundingClientRect();
    const [camX, camY] = this.camera();
    return [(clientX - box.left) / this.scale + camX, (clientY - box.top) / this.scale + camY];
  }

  press(clientX: number, clientY: number) {
    if (this.paused || this.leaving || this.night) return;
    const [x, y] = this.world2d(clientX, clientY);
    this.hooks.moved?.();
    const cell = this.cellAt(x, y);
    this.pointer = { x: clientX, y: clientY, since: this.time, chore: false, moved: false };
    if (this.pose) this.setPose(null);
    this.queue = [];
    if (Math.abs(x - this.frog.x) < 12 && y < this.frog.y + 3 && y > this.frog.y - 26 && !cell) { this.pointer = null; return this.petFrog(); }
    const spot = this.world.spots.find(({ hit: [hx, hy, hw, hh] }) => hw && x >= hx - 3 && x <= hx + hw + 3 && y >= hy - 3 && y <= hy + hh + 8);
    const job = cell && this.life.job(cell);
    if (job) { this.path = []; this.goal = null; this.chore = job.kind; this.queue = [cell]; this.pointer.chore = true; }
    else if (spot) this.goTo(this.nearest(spot));
    else this.route(x, y);
  }

  private nearest(spot: Spot) {
    const same = this.world.spots.filter((s) => s.hit[2] && s.hit.join() === spot.hit.join());
    return same.reduce((a, b) => (Math.hypot(b.x - this.x, b.y - this.y) < Math.hypot(a.x - this.x, a.y - this.y) ? b : a));
  }

  drag(clientX: number, clientY: number) {
    const p = this.pointer;
    if (!p) return;
    if (Math.hypot(clientX - p.x, clientY - p.y) > 6) p.moved = true;
    p.x = clientX;
    p.y = clientY;
    if (!p.chore) return;
    const cell = this.cellAt(...this.world2d(clientX, clientY));
    if (cell && !this.queue.includes(cell) && this.life.job(cell)?.kind === this.chore) this.queue.push(cell);
  }

  release() {
    if (this.pointer && this.steering) this.path = [];
    this.pointer = null;
  }

  private get steering() { return Boolean(this.pointer && !this.pointer.chore && this.time - this.pointer.since > 0.22); }

  goTo(spot: Spot) {
    if (this.pose) this.setPose(null);
    this.route(spot.x, spot.y);
    this.goal = spot;
    if (!this.path.length) this.arrive();
  }

  private arrive() {
    const spot = this.goal!;
    this.goal = null;
    if (Math.hypot(spot.x - this.x, spot.y - this.y) > 30) return;
    this.dir = Math.abs(spot.marker[0] - this.x) > 12 ? (spot.marker[0] < this.x ? 'left' : 'right') : spot.marker[1] > this.y ? 'down' : 'up';
    this.use(spot);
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
    this.path = [];
    let corner: [number, number] = [this.x, this.y];
    for (let i = 0; i < steps.length; i++) {
      while (i + 1 < steps.length && this.clear(corner, steps[i + 1])) i++;
      this.path.push(steps[i]);
      corner = steps[i];
    }
  }

  private clear([ax, ay]: [number, number], [bx, by]: [number, number]) {
    const far = Math.ceil(Math.hypot(bx - ax, by - ay) / 3);
    for (let i = 1; i <= far; i++) if (!this.fits(ax + ((bx - ax) * i) / far, ay + ((by - ay) * i) / far)) return false;
    return true;
  }

  private step(dx: number, dy: number, dt: number) {
    const move = SPEED * (this.zoomies > 0 ? 1.45 : 1) * dt;
    const [side, tall]: [Dir | '', Dir | ''] = [dx ? (dx < 0 ? 'left' : 'right') : '', dy ? (dy < 0 ? 'up' : 'down') : ''];
    const slant = Math.min(Math.abs(dx), Math.abs(dy)) / Math.max(Math.abs(dx), Math.abs(dy));
    if (slant < 0.7 || (this.dir !== side && this.dir !== tall)) this.dir = (Math.abs(dx) > Math.abs(dy) ? side : tall) || 'down';
    const foot = Math.floor(this.walked / 18);
    this.walked += move;
    if (Math.floor(this.walked / 18) !== foot) {
      play('step');
      if (this.world.name === 'garden' && !calm.matches) this.bits.push({ x: this.x + (Math.random() - 0.5) * 6, y: this.y, vx: -dx * 4, vy: -10, fall: 20, t: 0.35, color: 'rgb(255 250 230 / .7)', size: 2 });
    }
    return move;
  }

  private slide(dx: number, dy: number, move: number) {
    const [nx, ny] = [this.x + dx * move, this.y + dy * move];
    let walked = false;
    if (dx && this.fits(nx, this.y)) { this.x = nx; walked = true; }
    if (dy && this.fits(this.x, ny)) { this.y = ny; walked = true; }
    if (walked || (dx && dy)) return walked;
    for (let off = 2; off <= 9; off++) for (const way of [-1, 1]) {
      const [px2, py2] = dx ? [nx, this.y + off * way] : [this.x + off * way, ny];
      const [qx, qy] = dx ? [this.x, this.y + move * way] : [this.x + move * way, this.y];
      if (this.fits(px2, py2) && this.fits(qx, qy)) { [this.x, this.y] = [qx, qy]; return true; }
    }
    return false;
  }

  private update(dt: number) {
    const { door } = this.world;
    const close = this.passage || Math.hypot(this.x - door.x, this.y - door.y) < 46;
    door.open += ((close ? 1 : 0) - door.open) * (1 - Math.exp(-dt * 11));
    if (this.passage) return this.pass(dt);
    this.walking = false;
    if (this.night) return this.setOffer(null);
    if (this.paused || this.leaving) return;

    let dx = Number(this.keys.has('right')) - Number(this.keys.has('left'));
    let dy = Number(this.keys.has('down')) - Number(this.keys.has('up'));
    if (dx || dy) { this.queue = []; this.hooks.moved?.(); }
    else if (this.steering) {
      const [tx, ty] = this.world2d(this.pointer!.x, this.pointer!.y);
      if (Math.hypot(tx - this.x, ty - this.y) > 8) { dx = tx - this.x; dy = ty - this.y; }
      else this.path = [];
    }
    if (this.pose && (dx || dy)) this.setPose(null);
    if (this.swing) {
      this.walking = false;
    } else if (dx || dy) {
      this.path = [];
      this.goal = null;
      this.aim = '';
      const len = Math.hypot(dx, dy);
      const ways: [number, number] = [dx / len, dy / len];
      if (Math.abs(ways[0]) < 0.12) ways[0] = 0;
      if (Math.abs(ways[1]) < 0.12) ways[1] = 0;
      this.walking = this.slide(ways[0], ways[1], this.step(dx, dy, dt));
    } else if (this.path.length) {
      const [tx, ty] = this.path[0];
      dx = tx - this.x;
      dy = ty - this.y;
      const dist = Math.hypot(dx, dy);
      const move = dist > 0.01 ? this.step(dx, dy, dt) : SPEED;
      if (dist <= move) { [this.x, this.y] = [tx, ty]; this.path.shift(); }
      else { this.x += (dx / dist) * move; this.y += (dy / dist) * move; }
      this.walking = true;
      if (!this.path.length && this.goal) this.arrive();
    } else if (this.queue.length) {
      const cell = this.queue[0];
      const [x, y] = this.middle(cell);
      if (this.life.job(cell)?.kind !== this.chore && this.life.job(cell)?.kind !== 'dry') this.queue.shift();
      else if (Math.hypot(x - this.x, y + 4 - this.y) <= REACH) { this.queue.shift(); this.aim = cell; this.toil(cell); }
      else {
        this.route(x, y + 19);
        if (!this.path.length) this.queue.shift();
      }
    }

    if (!this.paused) this.setOffer(this.lookAround());
    if (this.holding && !this.swing && this.offered?.kind === this.chore && this.offered.cell) this.offered.run();

    const zone = this.world.zones.find((z) => this.x >= z.x && this.x < z.x + z.w && this.y >= z.y && this.y < z.y + z.h);
    if (zone && zone.title !== this.zone) { this.zone = zone.title; this.hooks.room?.(zone.title); }

    if (this.world.exits.some((e) => this.x > e.x && this.x < e.x + e.w && this.y > e.y && this.y < e.y + e.h)) {
      this.leaving = true;
      this.onExit?.();
    }
  }

  get style(): Style { return { look: this.look, dress: this.life.s.dress, bow: this.life.s.owned.includes('bow') }; }

  private stance(): Stance {
    const tenth = (v: number) => Math.round(v * 10) / 10;
    const { pose } = this;
    return {
      place: this.place, x: tenth(this.x), y: tenth(this.y), z: tenth(pose?.z ?? 0), dir: this.dir,
      walking: this.walking || Boolean(this.passage), cut: pose?.cut ?? 0, asleep: Boolean(pose?.asleep),
    };
  }

  emote(what: Emote) {
    if (this.said && this.said.t < 0.6) return;
    this.said = { what, t: 0 };
    if (what === 'heart') this.burst('heart', this.x, this.y - 40, 4);
    play('soft');
    this.link?.emote(what);
  }

  private scatter() {
    const [x, y] = [this.x, this.y];
    for (let i = 0; i < 20; i++) {
      const [nx, ny] = [x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 40];
      if (!this.fits(nx, ny) || this.cellAt(nx, ny)) continue;
      [this.x, this.y] = [nx, ny];
      break;
    }
    this.callFrog(-17, 13);
  }

  join(url: string, spread: boolean) {
    if (spread) this.scatter();
    this.look = myLook();
    const { crowd, life, hooks } = this;
    const count = () => hooks.company?.(crowd.size, link.open);
    const link = new Link(url, {
      arrive: (visitors, plots, lit) => {
        this.pending.clear();
        this.queue = [];
        crowd.fill(visitors);
        life.shared = {
          plots, lit, aged: performance.now(), ready: () => link.open, flip: (lamp, on) => link.lamp(lamp, on),
          send: (cell, chore, crop) => { this.pending.set(cell, (this.pending.get(cell) ?? 0) + 1); link.tend(cell, chore, crop); },
        };
        count();
      },
      join: (visitor) => { crowd.add(visitor); count(); },
      leave: (id) => { crowd.remove(id); count(); },
      move: (id, at) => crowd.get(id)?.hear(at, performance.now() / 1000),
      style: (id, style) => { const guest = crowd.get(id); if (guest) guest.style = style; },
      emote: (id, what) => {
        const guest = crowd.get(id);
        if (!guest) return;
        guest.said = { what, t: 0 };
        if (what === 'heart' && guest.place === this.place) this.burst('heart', guest.x, guest.y - 40, 4);
      },
      lamp: (id, on) => { const { shared } = life; if (shared) shared.lit = [...shared.lit.filter((l) => l !== id), ...(on ? [id] : [])]; },
      tend: ({ by, ok, cell, chore, crop, plot }, mine) => {
        life.tickShared();
        const waiting = (this.pending.get(cell) ?? 0) - (mine ? 1 : 0);
        if (mine) this.pending.set(cell, waiting);
        if (life.shared && waiting <= 0) { if (plot) life.shared.plots[cell] = plot; else delete life.shared.plots[cell]; }
        if (!ok) { life.undo(chore, crop); this.tell('Someone got there first'); return; }
        const guest = mine ? null : crowd.get(by);
        if (!guest) return;
        guest.swing = { t: 0, tool: TOOLS[chore] ?? '', dir: guest.dir };
        if (this.place === 'garden') this.burst(PUFFS[chore], ...this.middle(cell), 5);
      },
      alone: () => { crowd.clear(); life.shared = null; count(); },
    });
    this.link = link;
    link.begin(this.style, this.stance());
  }

  private lookAround(): Offer | null {
    if (this.pose) return { label: 'Get up', marker: [this.x, -99], run: () => this.setPose(null) };
    const [fx, fy] = AHEAD[this.dir];
    const cells = [this.aim, this.cellAt(this.x + fx * 13, this.y - 4 + fy * 13), this.cellAt(this.x, this.y - 3)];
    for (const cell of cells) {
      const job = cell && this.life.job(cell);
      if (!job) continue;
      const [x, y] = this.middle(cell);
      return { label: job.label, marker: [x, y], cell, kind: job.kind, run: () => this.toil(cell) };
    }
    let near: Spot | null = null;
    let least = Infinity;
    for (const spot of this.world.spots) {
      const dist = Math.hypot(spot.x - this.x, (spot.y - this.y) * 1.1);
      if (dist < (spot.reach ?? 24) && dist < least) { least = dist; near = spot; }
    }
    if (near) { const spot = near; return { label: typeof spot.label === 'string' ? spot.label : spot.label(), marker: spot.marker, run: () => this.use(spot) }; }
    const held = ITEMS[this.life.s.held];
    if (held.kind === 'food') return { label: `Eat ${held.name.toLowerCase()}`, marker: [this.x, -99], run: () => this.eat() };
    return null;
  }

  private setOffer(offer: Offer | null) {
    if (offer?.label !== this.offered?.label) this.hooks.offer?.(offer?.label ?? null);
    this.offered = offer;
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
    if (this.pointer?.chore) return;
    const pull = 1 - Math.exp(-dt * 13);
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
    world.under.forEach((draw) => draw(ctx, time));
    if (this.offered?.cell) this.corners(...this.middle(this.offered.cell));
    const { pose, life } = this;
    const me: Body = {
      x: this.x, y: this.y, z: pose?.z, dir: this.dir, step: this.walking || this.passage ? Math.floor(this.walked / 9) % 4 : 0,
      cut: pose?.cut, asleep: Boolean(pose?.asleep), blink: 0, style: this.style, swing: this.swing, frog: this.frog, hop: this.hop, said: this.said,
    };
    const everyone = [...this.crowd.in(world.name), me];
    [...world.things, ...everyone.flatMap((body) => this.figures(body))].sort((a, b) => a.y - b.y).forEach((t) => t.draw(ctx, time));
    const [vw, vh] = [canvas.width / scale + 2, canvas.height / scale + 2];
    const inside = world.name === 'inside' ? 0.6 : 1;
    if (life.dusk) px(ctx, `rgb(255 130 90 / ${life.dusk * 0.14 * inside})`, cx - 1, cy - 1, vw, vh);
    if (life.night) px(ctx, `rgb(38 40 120 / ${life.night * 0.42 * inside})`, cx - 1, cy - 1, vw, vh);
    world.over.forEach((draw) => draw(ctx, time));
    const dark = Math.max(life.night, life.dusk * 0.6);
    if (dark > 0.05) {
      ctx.globalCompositeOperation = 'lighter';
      for (const { x, y, r, on } of world.glow) {
        if (!on() || x + r < cx || x - r > cx + vw || y + r < cy || y - r > cy + vh) continue;
        const wide = r * (1 + Math.sin(time * 5 + x) * 0.02);
        const light = ctx.createRadialGradient(x, y, 1, x, y, wide);
        light.addColorStop(0, `rgb(255 190 100 / ${0.42 * dark})`);
        light.addColorStop(1, 'rgb(255 170 80 / 0)');
        ctx.fillStyle = light;
        ctx.fillRect(x - wide, y - wide, wide * 2, wide * 2);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    for (const b of this.bits) {
      const [x, y] = [this.snap(b.x), this.snap(b.y)];
      if (b.size) { px(ctx, b.color, x, y, b.size, b.size); continue; }
      px(ctx, b.color, x - 3, y - 2, 3, 3); px(ctx, b.color, x + 1, y - 2, 3, 3); px(ctx, b.color, x - 3, y, 7, 1); px(ctx, b.color, x - 2, y + 1, 5, 1); px(ctx, b.color, x - 1, y + 2, 3, 1); px(ctx, b.color, x, y + 3);
    }
    for (const { item, from, t } of this.pops) {
      const k = calm.matches ? 1 : glide(Math.min(1, t / 0.35));
      const x = from[0] + (this.x - from[0]) * k;
      const y = from[1] + (this.y - 52 - from[1]) * k - Math.sin(k * Math.PI) * 14;
      ctx.drawImage(icon(item), this.snap(x - 8), this.snap(y - 8));
    }
    for (const body of everyone) if (body.asleep) for (let i = 0; i < 3; i++) {
      const k = (time * 0.6 + i / 3) % 1;
      const [x, y] = [Math.round(body.x + 14 + k * 10), Math.round(body.y - 34 - k * 18)];
      const s = 3 + i;
      px(ctx, '#fffaf0', x, y, s, 1); px(ctx, '#fffaf0', x, y + s - 1, s, 1); for (let j = 1; j < s - 1; j++) px(ctx, '#fffaf0', x + s - 1 - j, y + j);
    }
    for (const body of everyone) if (body.said) this.bubble(body.x, body.y - 47 - (calm.matches ? 0 : 4 * (1 - glide(Math.min(1, body.said.t / 0.2)))), body.said.what);
    if (this.offered && !this.offered.cell && this.offered.marker[1] > -99) {
      const [mx, my] = this.offered.marker;
      this.bubble(mx, Math.max(cy + 9, my - 8) + this.snap(Math.sin(time * 4) * 1.5), 'heart');
    }
    if (this.night) {
      const t = this.night.t;
      const shut = Math.max(0, Math.min(1, t < 2 ? (t - 0.7) / 0.7 : (3 - t) / 0.8));
      px(ctx, `rgb(30 26 66 / ${shut})`, cx - 1, cy - 1, vw, vh);
    }
    this.curtain();
  }

  private figures({ x, y, z, dir, step, cut, asleep, blink, style, swing, frog, hop }: Body): Thing[] {
    const beat = (frog.walked % HOP) / HOP;
    const lift = calm.matches ? 0 : this.snap(Math.sin(beat * Math.PI) * 8 + Math.abs(Math.sin((hop / 0.5) * Math.PI * 2)) * 7);
    const squash = !beat || calm.matches ? 0 : beat < 0.12 || beat > 0.88 ? -1 : beat < 0.55 ? 1 : 0;
    return [
      {
        y: z ?? y,
        draw: (ctx, time) => {
          const behind = swing?.dir === 'up';
          if (swing && behind) this.tool(ctx, swing, x, y);
          drawArtist(ctx, this.snap(x), this.snap(y), dir, swing ? 1 : step, asleep || (time + blink) % 4.1 < 0.13, DRESSES[style.dress] ?? DRESSES[0], cut, style.look);
          if (swing && !behind) this.tool(ctx, swing, x, y);
        },
      },
      {
        y: frog.y,
        draw: (ctx, time) => {
          drawCritter(ctx, 'frog', this.snap(frog.x), this.snap(frog.y), frog.dir, squash, lift, (time + blink) % 3.4 < 0.13);
          if (!style.bow) return;
          const [bx, by] = [this.snap(frog.x), this.snap(frog.y) - 20 - lift - squash * 2];
          for (const side of [-1, 1]) { px(ctx, LINE, bx + (side < 0 ? -6 : 1), by - 3, 6, 7); px(ctx, '#f2849e', bx + (side < 0 ? -5 : 2), by - 2, 4, 5); }
          px(ctx, LINE, bx - 2, by - 2, 4, 5); px(ctx, '#f9b7c1', bx - 1, by - 1, 2, 3);
        },
      },
    ];
  }

  private bubble(x: number, y: number, what: Emote) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(this.snap(x), this.snap(y));
    px(ctx, LINE, -7, -7, 15, 12);
    px(ctx, LINE, -6, -8, 13, 14);
    px(ctx, '#fffaf0', -6, -7, 13, 12);
    px(ctx, LINE, -1, 6, 3, 2);
    if (what === 'hi') pixelText(ctx, 'HI', 0, -3, '#b03a66');
    else {
      px(ctx, '#ff7fa3', -3, -4, 3, 3);
      px(ctx, '#ff7fa3', 1, -4, 3, 3);
      px(ctx, '#ff7fa3', -3, -2, 7, 1);
      px(ctx, '#ff7fa3', -2, -1, 5, 1);
      px(ctx, '#ff7fa3', -1, 0, 3, 1);
      px(ctx, '#ff7fa3', 0, 1);
    }
    ctx.restore();
  }

  private tool(ctx: CanvasRenderingContext2D, { t, tool, dir }: Swing, x: number, y: number) {
    if (!tool) return;
    const k = calm.matches ? 0.5 : Math.min(1, t / SWING);
    const [fx, fy] = AHEAD[dir];
    const flip = dir === 'left' ? -1 : 1;
    ctx.save();
    ctx.translate(this.snap(x + fx * 11 + (fx ? 0 : 7)), this.snap(y - 13 + fy * 5));
    ctx.scale(flip, 1);
    ctx.rotate(tool === 'hoe' ? -1 + ease(k) * 1.9 : Math.sin(k * Math.PI) * 0.7);
    ctx.drawImage(icon(tool), -5, -13);
    ctx.restore();
  }

  private corners(x: number, y: number) {
    const r = 8 + (Math.sin(this.time * 6) > 0 ? 0 : 1);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const [cx, cy] = [x + (sx < 0 ? -r : r - 5), y + (sy < 0 ? -r : r - 5)];
      px(this.ctx, '#fffaf0', cx, sy < 0 ? cy : cy + 3, 5, 2);
      px(this.ctx, '#fffaf0', sx < 0 ? cx : cx + 3, cy, 2, 5);
    }
  }

  spotFor(id: string) { return this.world.spots.find((s) => s.piece?.id === id); }
  get spots() { return this.world.spots; }
}

export async function startPreview(canvas: HTMLCanvasElement) {
  const data = readData();
  const life = new Life(false);
  const inside = buildHome(data, await loadPixels(data.pieces), life);
  const pictures = inside.spots.filter((s) => s.piece);
  const last = pictures[pictures.length - 1];
  if (pictures.length) inside.start = [last.x, last.y + 30];
  const game = new Game(canvas, inside, life, {}, 1.25);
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

export async function startMuseum(canvas: HTMLCanvasElement, hooks: Hooks, at: string | null, live = '') {
  const data = readData();
  const life = new Life();
  const inside = buildHome(data, await loadPixels(data.pieces), life);
  const walker = { x: 0, y: 0 };
  const garden = buildYard(data, life, walker);
  const wanted = inside.spots.find((s) => s.piece?.id === at);
  const game = new Game(canvas, wanted ? inside : garden, life, hooks, 1, wanted && [wanted.x, wanted.y]);
  Object.defineProperties(walker, { x: { get: () => game.at.x }, y: { get: () => game.at.y } });
  const gate = (garden.cols * T) / 2;
  const hall = (inside.cols * T) / 2;
  let indoors = Boolean(wanted);
  game.onExit = () => {
    indoors = !indoors;
    if (indoors) game.enter(inside, [gate, 10.1 * T], [hall, inside.rows * T - 3], inside.start, 'up');
    else game.enter(garden, [hall, inside.rows * T + 4], [gate, 10.3 * T], [gate, 12.7 * T], 'down');
  };
  if (live) game.join(live, !wanted);
  game.start();
  addEventListener('pagehide', () => life.save());
  return { game, life, total: data.pieces.length };
}
