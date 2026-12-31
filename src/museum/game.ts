import { pixelText, px, textWidth, type Ctx, type Dir } from './art';
import { LINE, blobs, drawArtist, drawCritter } from './critters';
import { FRIENDS, HUG, OFF, meeting, type Act } from './meet';
import { CLOTHES, FROG_LAG, HIDING, LEAP, drawHiding } from './hamper';
import { ALONE, Crowd, HOP, LEASH, SWING, followPet, newPet, type Body, type Said, type Swing } from './crowd';
import { buildFarm } from './farmyard';
import type { Chore } from './garden';
import { goldWorth } from './farm';
import { buildDock } from './dock';
import { buildCafe } from './cafe';
import { buildGallery } from './gallery';
import { buildGiftShop } from './giftshop';
import { buildHome } from './home';
import { icon } from './items';
import { T, loadPixels, view, type Door, type MuseumData, type Panel, type Player, type Pose, type Spot, type Thing, type World } from './kit';
import { DRESSES, DRINKS, ITEMS, KEY, Life, short } from './life';
import { Link } from './link';
import { gap, sidesOf, type Sides } from './reach';
import { Pace, SHORTEST, lamplight } from './pace';
import { cafeMusic, play } from './sound';
import { EMOTES, drawFrogWear, drawWear } from './wear';
import type { Emote, Place, Stance, Style } from './wire';
import { BATH, BED, POOP, drawBubbles, drawFoam } from './washroom';
import { buildYard } from './yard';

const LONGEST = 0.05;
const SPEED = 98;
const REACH = 27;
const HEIGHT = 16;
const EXACT = 9;
const RIBBIT = 'ribbit';
const SLEEPY = 23 * 60;
const PASS_OUT = 26 * 60;
const outdoors = (place: Place) => place === 'garden' || place === 'farm';
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const glide = (t: number) => 1 - (1 - t) ** 3;
const SETTLE = 0.45;
const PERCH = 0.5;
const [SWAY, BUCKLE, LAND, STILL] = [1, 1.35, 1.9, 2.4];

interface Perch { x: number; y: number; z: number }
// The frog climbs into the bath and the bed with her.
function perchOf({ x, y, z = y, cut }: { x: number; y: number; z?: number; cut?: number; asleep?: boolean }): Perch | null {
  if (cut === BATH) return { x: x + 25, y: y - 7, z: z - 0.5 };
  if (cut === BED) return { x: x + 9, y: y + 19, z: z + 2 };
  return null;
}

function faint(t: number) {
  if (t < SWAY) return { angle: Math.sin(t * 7) * 0.1 * t, sink: 0, over: 0, bump: 0, shut: t % 0.5 > 0.28 };
  if (t < BUCKLE) { const k = ease((t - SWAY) / (BUCKLE - SWAY)); return { angle: 0.06 + k * 0.08, sink: k * 7, over: 0, bump: 0, shut: true }; }
  if (t < LAND) { const k = ((t - BUCKLE) / (LAND - BUCKLE)) ** 2; return { angle: 0.14 + (Math.PI / 2 - 0.14) * k, sink: 7 * (1 - k), over: k, bump: 0, shut: true }; }
  const k = Math.min(1, (t - LAND) / (STILL - LAND));
  const bump = Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k);
  return { angle: Math.PI / 2 - bump * 0.16, sink: 0, over: 1, bump: bump * 6, shut: true };
}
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
  away?(coins: number, from: string): void;
  flight?(flying: boolean): void;
  loaded?(part: number): void;
  friends?(): void;
  met?(): void;
  place?(place: Place): void;
  crate?(): void;
  card?(piece: string, tier: number): void;
}

interface Offer { label: string; marker: [number, number]; run(): void; cell?: string; kind?: string }
type Burst = Parameters<Player['burst']>[0];
const TOOLS: Partial<Record<Chore, string>> = { dig: 'hoe', water: 'can' };
const PUFFS: Record<Chore, Burst> = { dig: 'dirt', plant: 'dirt', water: 'water', pick: 'leaf' };
const SPARKS: Record<Burst, { colors: string[]; up: number; fall: number; size: number }> = {
  dirt: { colors: ['#a57352', '#c99f75', '#8d5f45'], up: 60, fall: 260, size: 2 },
  cloth: { colors: [''], up: 125, fall: 190, size: 1 },
  water: { colors: ['#b6e3e2', '#8acad2', '#e2f5f5'], up: 55, fall: 240, size: 2 },
  leaf: { colors: ['#86bc7c', '#b6dd90', '#669e70'], up: 20, fall: 70, size: 3 },
  heart: { colors: ['#ff7fa3', '#f9b7c1'], up: 26, fall: -10, size: 0 },
  spark: { colors: ['#fff1ab', '#ffffff', '#f9c8d1'], up: 45, fall: 60, size: 2 },
  dust: { colors: ['#fffaf0', '#e9ddcf', '#d8c9bd'], up: 16, fall: 6, size: 3 },
  coin: { colors: ['#efc04a', '#fff1ab', '#d39a2c'], up: 120, fall: 260, size: 3 },
  bubble: { colors: ['#ffffff', '#d5f0ee'], up: 22, fall: -20, size: 3 },
  poop: { colors: [''], up: 150, fall: 230, size: 1 },
  muck: { colors: ['#7a4f35', '#9a6a48', '#8acad2'], up: 95, fall: 260, size: 3 },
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
  private drop = 99;
  private shift: { x: number; y: number; t: number; down: boolean } | null = null;
  private yawned = 0;
  private hidden = 0;
  private leapt = 9;
  private swing: Swing | null = null;
  private said: Said | null = null;
  private link: Link | null = null;
  private crowd = new Crowd();
  private pending = new Map<string, number>();
  private pops: { item: string; from: [number, number]; t: number }[] = [];
  private bits: { x: number; y: number; vx: number; vy: number; fall: number; t: number; color: string; size: number; art?: HTMLCanvasElement }[] = [];
  private queue: string[] = [];
  private chore = '';
  private aim = '';
  private zoomies = 0;
  private perch: Perch | null = null;
  private perched = 0;
  private hop = 0;
  private flying = false;
  private lifted = 0;
  private big = 0;
  private typed = '';
  private taps: number[] = [];
  private sides = new Map<Spot, Sides>();
  places: Partial<Record<Place, World>> = {};
  private pointer: { x: number; y: number; since: number; chore: boolean; moved: boolean } | null = null;
  holding = false;
  private zone = '';
  private leaving = false;
  private passage: { t: number; from: [number, number]; to: [number, number]; enter: () => [number, number]; inside: boolean } | null = null;
  private frog = newPet(0, 0, 'down');
  private meet: { t: number; at: [number, number]; door: Door; act: Act | null } | null = null;
  hurry = false;
  private cam: [number, number] | null = null;
  private last = 0;
  private aged = 0;
  private time = 0;
  private frame = 0;
  private scale = 2;
  private grain = 2;
  private pace = new Pace();
  private drawn = 0;
  private stood = '';
  keys = new Set<Dir>();
  paused = false;
  seen = new Set<string>();

  constructor(private canvas: HTMLCanvasElement, private world: World, readonly life: Life, readonly hooks: Hooks = {}, private zoom = 1, at?: [number, number]) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    [this.x, this.y] = at ?? world.start;
    this.callFrog(-17, 13);
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    this.resize();
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    if (!w || !h) return;
    this.scale = Math.max(2, Math.min(8, Math.round(Math.min(w / 330, h / 205) * this.zoom * 0.84)));
    // One pixel of the art covers `scale` pixels of the screen and is drawn with `grain` of them. Slow computers draw fewer.
    this.grain = this.pace.grain(this.scale);
    this.canvas.width = Math.ceil((w * this.grain) / this.scale);
    this.canvas.height = Math.ceil((h * this.grain) / this.scale);
    this.canvas.style.width = `${(this.canvas.width * this.scale) / this.grain}px`;
    this.canvas.style.height = `${(this.canvas.height * this.scale) / this.grain}px`;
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
      if (now - this.last < SHORTEST) { this.frame = requestAnimationFrame(loop); return; }
      const gone = (now - this.last) / 1000;
      if (gone > 5) this.catchUp(Math.min(gone, this.life.idle));
      if (now - this.aged > 200) { this.aged = now; this.life.tickShared(now); }
      if (this.hooks.day) { const real = gone > 5 ? 0 : gone; this.life.farm.tick(real); this.life.collect(real); }
      this.last = now;
      // A slow computer takes several small turns, so the day passes and she walks at the same speed.
      for (let left = Math.min(0.2, gone); left > 0; left -= LONGEST) this.turn(Math.min(LONGEST, left), now);
      this.link?.stand(this.stance());
      this.link?.dress(this.style);
      const rest = this.paused ? 120 : this.still() ? 30 : 0;
      if (now - this.drawn >= rest) { this.drawn = now; this.render(); }
      if (!rest && this.pace.slow(gone, this.scale)) this.resize();
      this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
  }

  private turn(dt: number, now: number) {
    this.time += dt;
    if (!this.paused && !this.meet) this.life.tick(dt);
    this.drowse();
    this.update(dt);
    this.fly(dt);
    if (this.worried) this.fret(dt);
    else if (!this.meet?.act) followPet(this.frog, this.x, this.y, SPEED, this.zoomies > 0 || this.flying ? 2.2 : 1.35, dt);
    this.crowd.update(dt, now / 1000, SPEED);
    this.twinkle(dt);
    this.pan(dt);
  }

  catchUp(seconds: number) {
    const frogs = this.life.farm.away(seconds);
    const prints = this.life.away(seconds);
    const coins = frogs + prints;
    this.life.changed();
    if (seconds > 60 && coins > 0) this.hooks.away?.(coins, [prints > 0 && 'prints', frogs > 0 && 'frogs'].filter(Boolean).join(' and '));
  }

  // From eleven she yawns, and at two in the morning she drops where she stands and wakes up in bed.
  private drowse() {
    const { minute } = this.life.s;
    if (!this.hooks.day || this.paused || this.leaving || this.night || minute < SLEEPY) { this.yawned = Math.min(this.yawned, minute); return; }
    if (minute >= PASS_OUT) {
      const [x, y] = this.pose?.off ?? this.landing(this.x, this.y, 400) ?? [this.x, this.y];
      this.setFlying(false);
      this.setPose({ x, y, z: y, dir: 'down', cut: 0, asleep: true, off: [x, y] });
      this.drop = calm.matches ? 99 : 0;
      this.night = { t: calm.matches ? -2 : -5.4, slept: false };
      return;
    }
    if (minute - this.yawned < 28) return;
    this.yawned = minute;
    this.emote('sleepy');
    this.tell(minute < 24.9 * 60 ? 'Feeling sleepy' : 'So sleepy. Find your bed');
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private setWorld(world: World) {
    this.world = world;
    this.sides.clear();
    this.life.onFarm = world.name === 'farm';
    this.life.inCafe = world.name === 'cafe';
    cafeMusic(this.life.inCafe);
    this.hooks.place?.(world.name);
    if (this.hooks.day) this.life.changed();
    if (world.name === 'farm') this.life.finish('farm');
    this.zone = '';
    if (world.name !== 'inside') this.shame();
    this.resize();
  }

  private shame() {
    if (!this.life.dirty) return;
    this.life.dirty = false;
    this.tell('Disgusting.');
    this.hop = 0.5;
    play('gurgle');
    this.hooks.did?.('unwashed');
  }

  private go(door: Door) {
    const world = this.places[door.to];
    const other = world?.doors.find((d) => d.to === this.place);
    if (!world || !other) return;
    this.leaving = true;
    const { dir, past: through } = door;
    const { past: from, land: to } = other;
    this.setFlying(false);
    const swap = () => {
      door.open = 0;
      other.open = 1;
      this.dir = dir;
      this.path = [];
      this.goal = null;
      this.setWorld(world);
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
      if (this.meet) this.greeted();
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
    const [w, h] = [this.canvas.width, this.canvas.height].map((n) => (n * this.scale) / this.grain);
    const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
    const t = p.inside ? p.t : 1 - p.t;
    const r = far * ease(t);
    const ring = Math.min(r * 0.35, 26);
    this.canvas.style.clipPath = `circle(${r}px at ${x}px ${y}px)`;
    view.style.background = `radial-gradient(circle at ${x}px ${y}px, #f392a4 ${r + ring}px, #f4df93 ${r + ring + 1}px ${r + ring * 2}px, #71a677 ${r + ring * 2 + 1}px)`;
  }

  private free(x: number, y: number) {
    const { cols, rows, solid } = this.world;
    const cx = Math.floor(x / T);
    const cy = Math.floor(y / T);
    return cx >= 0 && cy >= 0 && cx < cols && cy < rows && !solid[cy * cols + cx];
  }

  private fits(x: number, y: number) {
    if (this.flying) return x > 12 && y > 24 && x < this.world.cols * T - 12 && y < this.world.rows * T - 20;
    return this.lands(x, y);
  }

  private lands(x: number, y: number) {
    return this.free(x - 5, y) && this.free(x + 5, y) && this.free(x - 5, y - 4) && this.free(x + 5, y - 4);
  }

  get canFly() { return this.life.on('wings'); }
  get airborne() { return this.flying; }
  get canJump() { return this.life.on('charm'); }
  private setFlying(on: boolean) { if (this.flying !== on) { this.flying = on; this.hooks.flight?.(on); } }

  toggleFlight() {
    if (this.paused || this.leaving || this.night || (!this.flying && !this.canFly)) return;
    if (!this.flying) { this.setPose(null); this.path = []; this.setFlying(true); play('fly'); this.burst('spark', this.x, this.y - 10, 10); this.hooks.did?.('fly'); return; }
    const spot = this.landing(this.x, this.y, 40);
    if (!spot) { play('no'); this.tell('No room to land'); return; }
    this.path = [];
    [this.x, this.y] = spot;
    this.setFlying(false);
    play('soft');
  }

  private landing(x: number, y: number, far: number): [number, number] | null {
    for (let r = 0; r <= far; r += 4) for (let a = 0; a < 16; a++) {
      const [nx, ny] = [x + Math.cos((a / 8) * Math.PI) * r, y + Math.sin((a / 8) * Math.PI) * r];
      if (this.lands(nx, ny)) return [nx, ny];
    }
    return null;
  }

  visit(place: Place, x: number, y: number) {
    const world = this.places[place];
    if (!world || this.leaving || this.night) return;
    this.setPose(null);
    this.setFlying(false);
    this.path = [];
    this.goal = null;
    this.queue = [];
    if (world !== this.world) { for (const door of this.world.doors) door.open = 0; this.setWorld(world); }
    [this.x, this.y] = this.landing(x, y, 120) ?? world.start;
    this.dir = 'down';
    this.cam = null;
    this.callFrog(-17, 13);
    this.burst('spark', this.x, this.y - 20, 24);
    play('teleport');
    this.hooks.did?.('teleport');
  }

  near(x: number, y: number, far: number) { return this.crowd.in(this.place).some((g) => g.seated && Math.hypot(g.x - x, g.y - y) < far); }

  type(key: string) {
    this.typed = (this.typed + key.toLowerCase()).slice(-RIBBIT.length);
    if (this.typed === RIBBIT) this.bigFrog();
    return ['ri', 'rib', 'ribb', 'ribbi', RIBBIT].some((part) => this.typed.endsWith(part));
  }
  private bigFrog() {
    this.big = 60;
    this.taps = [];
    this.burst('spark', this.frog.x, this.frog.y - 20, 20);
    play('morning');
    this.life.secret('bigfrog');
  }

  private twinkle(dt: number) {
    if (calm.matches) return;
    const colors = ['#fff1ab', '#f3a9c4', '#a9b8f2', '#ffffff'];
    for (const b of [{ x: this.x, y: this.y - this.lifted, style: this.style, going: this.walking }, ...this.crowd.in(this.place).map((g) => ({ x: g.x, y: g.y - (g.flying ? HEIGHT : 0), style: g.style, going: g.step > 0 }))])
      if (b.going && b.style.wear.includes('stardust') && Math.random() < dt * 28)
        this.bits.push({ x: b.x + (Math.random() - 0.5) * 16, y: b.y - Math.random() * 22, vx: (Math.random() - 0.5) * 10, vy: 4, fall: 14, t: 0, color: colors[Math.floor(Math.random() * 4)], size: 2 });
  }

  get idle() { return !this.walking && !this.path.length; }

  private setPose(pose: Pose | null) {
    const from = [this.x, this.y];
    const hiding = (pose ?? this.pose)?.cut === HIDING;
    if (this.pose?.cut === HIDING && !pose) this.leapt = 0;
    if (!pose && this.pose) [this.x, this.y] = this.pose.off;
    this.pose = pose;
    this.path = [];
    this.goal = null;
    this.queue = [];
    if (pose) { this.x = pose.x; this.y = pose.y; this.dir = pose.dir; }
    const [x, y] = [from[0] - this.x, from[1] - this.y];
    const far = Math.hypot(x, y);
    this.shift = !calm.matches && !hiding && far > 2 && far < 80 ? { x, y, t: 0, down: Boolean(pose) } : null;
  }

  private taken({ x, y }: Pose) {
    const taken = this.crowd.in(this.place).some((g) => g.seated && Math.hypot(g.x - x, g.y - y) < 4);
    if (taken) this.tell('Taken');
    return taken;
  }
  // She gets up on the side she got in from.
  private from(pose: Pose): Pose { return this.lands(this.x, this.y) && Math.hypot(this.x - pose.x, this.y - pose.y) < 70 ? { ...pose, off: [this.x, this.y] } : pose; }
  rest(pose: Pose) { if (this.taken(pose)) return; this.setPose(this.from(pose)); if (this.near(pose.x, pose.y, 60)) this.life.secret('together'); this.hooks.did?.(this.place === 'inside' ? 'rest' : 'rest_outside'); }
  hide(pose: Pose) {
    if (this.taken(pose)) return;
    this.setPose(pose);
    this.hidden = 0;
    this.hooks.did?.('hide');
    play('fly');
  }
  private get leaping() { return this.pose?.cut === HIDING && this.hidden < 1 && !calm.matches; }
  // Clothes fly up when somebody lands in the hamper and again when they climb out.
  private laundry(dt: number) {
    const before = this.hidden;
    const inside = this.pose?.cut === HIDING;
    if (inside) this.hidden += dt;
    const past = (at: number) => inside && before < at && this.hidden >= at;
    if (past(LEAP)) { this.burst('cloth', this.x - 6, this.y - 24, 9); play('dig'); play('page'); }
    if (past(LEAP + FROG_LAG)) { this.burst('cloth', this.x + 10, this.y - 24, 5); play('page'); }
    if (past(LEAP + 0.5)) play('pick');
    if (!this.leapt) { this.burst('cloth', this.x, this.y - 42, 11); this.burst('heart', this.x, this.y - 54, 3); play('page'); play('soft'); this.callFrog(-17, 6); }
    this.leapt += dt;
  }
  sleep(pose: Pose) { if (this.taken(pose) || !this.life.sleepy) return; this.setPose(this.from(pose)); this.night = { t: calm.matches ? 0 : -2.6, slept: false }; play('soft'); }
  party() { for (const [x, y] of [[-26, -30], [0, -46], [26, -30]]) { this.burst('spark', this.x + x, this.y + y, 14); this.burst('heart', this.x + x, this.y + y, 5); } }
  panel(name: Panel) { this.hooks.panel?.(name); }
  tell(text: string) { this.hooks.tell?.(text); }
  pop(item: string, from: [number, number]) { this.pops.push({ item, from, t: 0 }); }
  burst(kind: Burst, x: number, y: number, n = 6) {
    if (calm.matches && kind !== 'heart') return;
    const { colors, up, fall, size } = SPARKS[kind];
    for (let i = 0; i < n; i++) this.bits.push({ art: kind === 'cloth' ? CLOTHES[Math.floor(Math.random() * CLOTHES.length)] : kind === 'poop' ? POOP : undefined, x: x + (Math.random() - 0.5) * 12, y: y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * (kind === 'cloth' ? 130 : kind === 'poop' ? 190 : kind === 'muck' ? 90 : 50), vy: -up * (0.5 + Math.random() * 0.7), fall, t: 0, color: colors[i % colors.length], size });
  }

  private fall(dt: number) {
    const before = this.drop;
    this.drop += dt;
    const past = (at: number) => before < at && this.drop >= at;
    if (past(SWAY)) { this.hop = 0.5; play('soft'); }
    if (past(LAND)) { this.burst('dust', this.x - 14, this.y - 2, 6); this.burst('dust', this.x + 16, this.y - 2, 8); this.hop = 0.5; play('dig'); }
  }

  private get worried() { return Boolean(this.pose?.asleep && !this.pose.cut) && this.drop > LAND && !calm.matches; }
  private fret(dt: number) {
    const { frog } = this;
    const a = (this.drop - LAND) * 2.4 + 2.6;
    const [dx, dy] = [this.x - 8 + Math.cos(a) * 38 - frog.x, this.y + 6 + Math.sin(a) * 13 - frog.y];
    const far = Math.hypot(dx, dy);
    const move = Math.min(far, SPEED * 1.7 * dt);
    if (far < 0.5) return;
    frog.x += (dx / far) * move; frog.y += (dy / far) * move; frog.walked += move;
    frog.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
  }

  private climb(dt: number) {
    const spot = this.pose && perchOf(this.pose);
    if (spot) this.perch = spot;
    const before = this.perched;
    this.perched = calm.matches ? Number(Boolean(spot)) : Math.max(0, Math.min(1, before + ((spot && !this.shift ? 1 : spot ? 0 : -1) * dt) / PERCH));
    if (before < 1 && this.perched === 1 && this.pose?.cut === BATH) { this.burst('water', this.perch!.x, this.perch!.y - 14, 8); this.burst('bubble', this.perch!.x, this.perch!.y - 16, 10); play('splash'); }
  }

  private fly(dt: number) {
    this.climb(dt);
    this.laundry(dt);
    this.fall(dt);
    if (this.shift && (this.shift.t += dt) > SETTLE) this.shift = null;
    for (const pop of this.pops) pop.t += dt;
    this.pops = this.pops.filter((p) => p.t < 1);
    for (const b of this.bits) { b.t += dt; b.vy += b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    this.bits = this.bits.filter((b) => b.t < (b.art ? 1.1 : 0.75));
    this.hop = Math.max(0, this.hop - dt);
    this.zoomies = Math.max(0, this.zoomies - dt);
    this.big = Math.max(0, this.big - dt);
    this.lifted += ((this.flying ? HEIGHT : 0) - this.lifted) * (1 - Math.exp(-dt * 9));
    if (this.swing && (this.swing.t += dt) > SWING) this.swing = null;
    if (this.said && (this.said.t += dt) > 2.4) this.said = null;
    if (!this.night) return;
    this.night.t += dt;
    if (this.night.t > 1.5 && !this.night.slept) { this.night.slept = true; this.life.sleep(); this.wake(); }
    if (this.night.t > 3) { this.night = null; this.setPose(null); play('morning'); this.hooks.day?.(); }
  }

  private wake() {
    this.yawned = 0;
    const home = this.places.inside;
    if (this.pose?.cut || !home?.bed) return;
    this.setPose(null);
    if (this.world !== home) this.setWorld(home);
    this.setPose(home.bed);
    this.shift = null;
    this.perched = 1;
    this.cam = null;
    this.callFrog(-17, 26);
  }

  petFrog() {
    this.hop = 0.5;
    this.frog.dir = 'down';
    this.burst('heart', this.frog.x, this.frog.y - 26, 5);
    play('soft');
    this.hooks.did?.('pet_frog');
    this.life.repeat('frog', 'frog', 10);
    this.taps = [...this.taps.filter((t) => this.time - t < 2.5), this.time];
    if (this.taps.length >= 5) this.bigFrog();
  }

  act() {
    if (this.paused || this.leaving || this.night || this.swing) return;
    this.offered?.run();
  }

  private use(spot: Spot) {
    if (spot.use) { const label = typeof spot.label === 'string' ? spot.label : spot.label(); spot.use(this); this.hooks.did?.(label); }
    else this.hooks.open?.(spot);
  }

  private cellAt(x: number, y: number) {
    const cx = Math.floor(x / T);
    const cy = Math.floor(y / T);
    return !this.flying && this.world.soil?.(cx, cy) ? `${cx},${cy}` : '';
  }

  private middle(cell: string): [number, number] {
    const [cx, cy] = cell.split(',').map(Number);
    return [cx * T + 8, cy * T + 8];
  }

  puff(kind: Chore, cell: string) { this.burst(PUFFS[kind], ...this.middle(cell), 3); }

  private toil(cell: string) {
    const job = this.life.job(cell);
    if (!job) return;
    if (job.kind === 'dry') { this.queue = []; play('no'); this.tell('Fill the can at the pond or the barrel'); return; }
    const [x, y] = this.middle(cell);
    const [dx, dy] = [x - this.x, y - this.y + 4];
    if (Math.hypot(dx, dy) > 7) this.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    let gold = 0;
    const work = (at: string) => {
      const golden = this.life.plots[at]?.gold;
      const crop = this.life.work(at);
      if (golden && crop) gold += Math.round(goldWorth(this.life.level('golden')) * this.life.worth(crop));
      return crop;
    };
    const crop = work(cell);
    const [cx, cy] = cell.split(',').map(Number);
    const beside = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].slice(0, this.life.level('wide') * 2);
    for (const [ox, oy] of beside) {
      const next = `${cx + ox},${cy + oy}`;
      if (!this.world.soil?.(cx + ox, cy + oy) || this.life.job(next)?.kind !== job.kind) continue;
      const extra = work(next);
      this.burst(PUFFS[job.kind], ...this.middle(next), 3);
      if (extra) this.pop(extra, this.middle(next));
    }
    this.chore = job.kind;
    this.swing = { t: 0, tool: TOOLS[job.kind] ?? '', dir: this.dir };
    play(job.kind);
    this.burst(PUFFS[job.kind], x, y, job.kind === 'plant' ? 3 : 7);
    if (crop) this.pop(crop, [x, y - 8]);
    if (gold) {
      this.life.earn(gold);
      this.burst('coin', x, y - 10, 30);
      play('gold');
      this.tell(`Golden harvest! +${short(gold)}`);
    }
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
    this.life.s.tally[`ate-${food}`] = 1;
    if (Object.keys(ITEMS).every((id) => !ITEMS[id as keyof typeof ITEMS].sell || ITEMS[id as keyof typeof ITEMS].kind !== 'food' || this.life.s.tally[`ate-${id}`])) this.life.secret('chef');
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
    if (this.leaping) return;
    if (this.pose) this.setPose(null);
    this.queue = [];
    if (Math.abs(x - this.frog.x) < 12 && y < this.frog.y + 3 && y > this.frog.y - 26 && !cell) { this.pointer = null; return this.petFrog(); }
    const spot = this.world.spots.find(({ off, hit: [hx, hy, hw, hh] }) => hw && !off?.() && x >= hx - 3 && x <= hx + hw + 3 && y >= hy - 3 && y <= hy + hh + 8);
    const job = cell && this.life.job(cell);
    if (this.flying) this.path = [[x, y + HEIGHT]].map(([a, b]) => [Math.max(13, Math.min(this.world.cols * T - 13, a)), Math.max(25, Math.min(this.world.rows * T - 21, b))]);
    else if (job) { this.path = []; this.goal = null; this.chore = job.kind; this.queue = [cell]; this.pointer.chore = true; }
    else if (spot) this.goTo(this.nearest(spot));
    else this.route(x, y);
  }

  private nearest(spot: Spot) {
    const same = this.world.spots.filter((s) => s.hit[2] && !s.off?.() && s.hit.join() === spot.hit.join());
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
    if (!spot.piece && this.sidesFor(spot).ring.has(this.tile)) {
      this.path = [];
      const [hx, , hw] = spot.hit;
      this.dir = this.x < hx ? 'right' : this.x > hx + hw ? 'left' : spot.marker[1] > this.y ? 'down' : 'up';
      return this.use(spot);
    }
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
    const move = SPEED * (this.flying ? 1.9 : this.zoomies > 0 ? 1.45 : 1) * dt;
    const [side, tall]: [Dir | '', Dir | ''] = [dx ? (dx < 0 ? 'left' : 'right') : '', dy ? (dy < 0 ? 'up' : 'down') : ''];
    const slant = Math.min(Math.abs(dx), Math.abs(dy)) / Math.max(Math.abs(dx), Math.abs(dy));
    if (slant < 0.7 || (this.dir !== side && this.dir !== tall)) this.dir = (Math.abs(dx) > Math.abs(dy) ? side : tall) || 'down';
    const foot = Math.floor(this.walked / 18);
    this.walked += move;
    if (Math.floor(this.walked / 18) !== foot && !this.flying) {
      play('step');
      if (outdoors(this.world.name) && !calm.matches) this.bits.push({ x: this.x + (Math.random() - 0.5) * 6, y: this.y, vx: -dx * 4, vy: -10, fall: 20, t: 0.35, color: 'rgb(255 250 230 / .7)', size: 2 });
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

  // The first visit: she says hi, the frog hops over, they hug, then walk in together.
  introduce() {
    const door = this.world.doors.find((d) => d.to === 'inside');
    if (this.life.s.met || !door) return false;
    if (calm.matches) { this.life.s.met = true; this.life.save(); this.visit('inside', ...this.places.inside!.start); return false; }
    const at: [number, number] = [door.land[0], door.land[1] + 34];
    [this.x, this.y] = at;
    this.leaving = true;
    this.cam = null;
    this.meet = { t: -2.3, at, door, act: meeting(-1, 0) };
    return true;
  }

  private befriend(dt: number) {
    const meet = this.meet!;
    const before = meet.t;
    meet.t += dt;
    const past = (at: number) => before < at && meet.t >= at;
    if (meet.t < OFF) {
      const act = (meet.act = meeting(meet.t, view.w / 2 + 30));
      [this.x, this.y] = [meet.at[0] + act.x, meet.at[1]];
      this.dir = act.dir;
      this.walking = act.walking;
      if (act.walking) this.walked += SPEED * dt * 0.4;
      Object.assign(this.frog, { x: meet.at[0] + act.frog.x, y: meet.at[1] + act.frog.y, dir: act.frog.dir, walked: 0 });
      if (past(0.4)) this.emote('hi');
      for (const at of [0.5, 0.93, 1.36, FRIENDS, FRIENDS + 0.45]) if (past(at)) play('fly');
      for (let i = 1; i <= 6; i++) if (past(2 + i * (1.9 / 6))) { play('step'); this.burst('dust', this.frog.x, this.frog.y, 3); }
      if (past(4.3)) play('soft');
      if (past(4.7)) this.emote('heart');
      if (past(5.7)) play('fly');
      if (past(HUG)) { play('morning'); this.burst('spark', this.x, this.y - 24, 20); }
      for (const at of [HUG, HUG + 0.5, HUG + 1, HUG + 1.5]) if (past(at)) this.burst('heart', this.x, this.y - 40, 7);
      if (past(FRIENDS)) { this.burst('heart', this.x + 13, this.y - 44, 14); this.burst('spark', this.x + 13, this.y - 30, 20); play('jackpot'); this.hooks.friends?.(); }
      return;
    }
    if (meet.act) { meet.act = null; this.frog = newPet(this.x, this.y, 'down', this.frog.x - this.x, 0); }
    const [dx, dy] = [meet.door.land[0] - this.x, meet.door.land[1] - this.y];
    const dist = Math.hypot(dx, dy);
    const move = this.step(dx, dy, dt);
    this.walking = true;
    if (dist > move) { this.x += (dx / dist) * move; this.y += (dy / dist) * move; } else this.go(meet.door);
  }

  private greeted() {
    this.meet = null;
    this.hurry = false;
    this.life.s.met = true;
    this.life.touch();
    this.hooks.met?.();
  }

  private update(dt: number) {
    for (const door of this.world.doors) door.open += ((Math.hypot(this.x - door.x, this.y - door.y) < 46 ? 1 : 0) - door.open) * (1 - Math.exp(-dt * 11));
    if (this.passage) return this.pass(dt);
    this.walking = false;
    if (this.meet) return this.befriend(this.hurry ? dt * 4 : dt);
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
    if (this.leaping) dx = dy = 0;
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

    const zone = this.world.name !== 'garden' && this.world.zones.find((z) => this.x >= z.x && this.x < z.x + z.w && this.y >= z.y && this.y < z.y + z.h);
    if (zone && zone.title !== 'Washroom') this.shame();
    if (zone && zone.title !== this.zone) { this.zone = zone.title; this.hooks.room?.(zone.title); }

    if (this.flying && !this.canFly) this.toggleFlight();
    const door = !this.flying && this.world.doors.find(({ rect: [x, y, w, h] }) => this.x > x && this.x < x + w && this.y > y && this.y < y + h);
    if (door) this.go(door);
  }

  get style(): Style { return { dress: this.life.s.dress, wear: this.life.s.on }; }

  private stance(): Stance {
    const tenth = (v: number) => Math.round(v * 10) / 10;
    const { pose } = this;
    if (ALONE.includes(this.place)) return { place: 'farm', x: 100, y: 100, z: 0, dir: 'down', walking: false, cut: 0, asleep: false, flying: false };
    return {
      place: this.place, x: tenth(this.x), y: tenth(this.y), z: tenth(pose?.z ?? 0), dir: this.dir,
      walking: this.walking || Boolean(this.passage), cut: pose?.cut ?? 0, asleep: Boolean(pose?.asleep), flying: this.flying,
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
    const { crowd, life, hooks } = this;
    if (!life.s.dressed) life.wear(Math.floor(Math.random() * DRESSES.length));
    const count = () => hooks.company?.(crowd.size, link.open);
    const link = new Link(url, {
      drawings: (all) => { if (life.shared) life.shared.drawings = all; },
      drew: (how) => { if (how !== 'soon') { life.s.sketch = ''; life.save(); } this.tell({ hung: 'It is on the wall', waiting: 'It will hang after a look', soon: 'Wait a minute, then hang another' }[how]); },
      arrive: (visitors, plots, lit, drawings) => {
        this.pending.clear();
        this.queue = [];
        crowd.fill(visitors);
        life.shared = {
          plots, lit, drawings, hang: (ink) => link.draw(ink), aged: performance.now(), ready: () => link.open, flip: (lamp, on) => link.lamp(lamp, on),
          send: (cell, chore, crop, boost) => { this.pending.set(cell, (this.pending.get(cell) ?? 0) + 1); link.tend(cell, chore, crop, boost); },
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
        if (what === 'heart' && this.crowd.in(this.place).includes(guest)) this.burst('heart', guest.x, guest.y - 40, 4);
      },
      lamp: (id, on) => { const { shared } = life; if (shared) shared.lit = [...shared.lit.filter((l) => l !== id), ...(on ? [id] : [])]; },
      tend: ({ by, ok, cell, chore, crop, plot }, mine) => {
        life.tickShared();
        const waiting = (this.pending.get(cell) ?? 0) - (mine ? 1 : 0);
        if (mine) this.pending.set(cell, waiting);
        if (life.shared && waiting <= 0) { if (plot) life.shared.plots[cell] = plot; else delete life.shared.plots[cell]; }
        if (!ok) { life.undo(chore, crop, cell); this.tell('Someone got there first'); return; }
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

  private sidesFor(spot: Spot) {
    if (!this.sides.has(spot)) this.sides.set(spot, sidesOf(this.world, spot));
    return this.sides.get(spot)!;
  }
  private get tile() { return Math.floor((this.y - 2) / T) * this.world.cols + Math.floor(this.x / T); }

  // Her exact spot wins, then what she is facing, then the closest spot, then anything she is standing next to.
  private within(): Spot | null {
    const { cols } = this.world;
    const [fx, fy] = AHEAD[this.dir];
    const ahead = [9, 16].map((far) => Math.floor((this.y - 2 + fy * far) / T) * cols + Math.floor((this.x + fx * far) / T));
    let best: Spot | null = null;
    let least = [9, 0];
    for (const spot of this.world.spots) {
      if (spot.off?.()) continue;
      const far = Math.hypot(spot.x - this.x, (spot.y - this.y) * 1.1);
      const { body, ring } = this.sidesFor(spot);
      const beside = ring.has(this.tile);
      const rank = far < EXACT ? [0, far] : beside && ahead.some((at) => body.has(at)) ? [1, far] : far < (spot.reach ?? 24) ? [2, far] : beside ? [3, body.size ? Math.min(...[...body].map((at) => gap(at, cols, this.x, this.y - 2))) + far / 1000 : far] : null;
      if (rank && (rank[0] < least[0] || (rank[0] === least[0] && rank[1] < least[1]))) { least = rank; best = spot; }
    }
    return best;
  }

  private lookAround(): Offer | null {
    if (this.flying) return { label: 'Land', marker: [this.x, -99], run: () => this.toggleFlight() };
    if (this.leaping) return null;
    if (this.pose) return { label: this.pose.cut === HIDING ? 'Hop out' : 'Get up', marker: [this.x, -99], run: () => this.setPose(null) };
    const [fx, fy] = AHEAD[this.dir];
    const [aimX, aimY] = this.aim ? this.middle(this.aim) : [0, 0];
    if (!this.cellAt(aimX, aimY) || Math.hypot(aimX - this.x, aimY + 4 - this.y) > REACH) this.aim = '';
    const cells = [this.aim, this.cellAt(this.x + fx * 13, this.y - 4 + fy * 13), this.cellAt(this.x, this.y - 3)];
    for (const cell of cells) {
      const job = cell && this.life.job(cell);
      if (!job) continue;
      const [x, y] = this.middle(cell);
      return { label: job.label, marker: [x, y], cell, kind: job.kind, run: () => this.toil(cell) };
    }
    const near = this.within();
    if (near) return { label: typeof near.label === 'string' ? near.label : near.label(), marker: near.marker, run: () => this.use(near) };
    const held = ITEMS[this.life.s.held];
    if (held.kind === 'food') return { label: `${(DRINKS as readonly string[]).includes(this.life.s.held) ? 'Drink' : 'Eat'} ${held.name.toLowerCase()}`, marker: [this.x, -99], run: () => this.eat() };
    return null;
  }

  private setOffer(offer: Offer | null) {
    if (offer?.label !== this.offered?.label) this.hooks.offer?.(offer?.label ?? null);
    this.offered = offer;
  }

  private follow(): [number, number] {
    const w = this.canvas.width / this.grain;
    const h = this.canvas.height / this.grain;
    const along = (at: number, view: number, size: number) =>
      size <= view ? (size - view) / 2 : Math.max(0, Math.min(size - view, at - view / 2));
    return [along(this.x, w, this.world.cols * T), along(this.y - (this.world.name === 'dock' || this.world.name === 'gallery' ? 80 : outdoors(this.world.name) ? 48 : 20), h, this.world.rows * T)];
  }

  // Nothing moves but the scenery, which looks the same at half the speed.
  private still() {
    const [x, y] = this.camera();
    const now = [x, y, this.x, this.y, this.frog.x, this.frog.y].join();
    const same = now === this.stood;
    this.stood = now;
    return same && !this.bits.length && !this.pops.length && !this.night && !this.passage && !this.meet && !this.shift && !this.swing && !this.flying && !this.big && this.hop === 0 && this.drop >= 99 && !this.crowd.in(this.world.name).length;
  }

  private snap = (v: number) => Math.round(v * this.grain) / this.grain;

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
    const { ctx, world, canvas, time, grain: scale } = this;
    const [cx, cy] = this.camera();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    px(ctx, outdoors(world.name) ? '#9dca86' : world.name === 'shop' ? '#b48ad8' : world.name === 'cafe' ? '#c9566f' : world.name === 'dock' ? '#8c5a4a' : world.name === 'gallery' ? '#b5304c' : '#71a677', 0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, Math.round(-cx * scale), Math.round(-cy * scale));
    Object.assign(view, { x: cx, y: cy, w: canvas.width / scale + 1, h: canvas.height / scale + 1 });
    ctx.drawImage(world.base, 0, 0);
    world.under.forEach((draw) => draw(ctx, time));
    if (this.offered?.cell) this.corners(...this.middle(this.offered.cell));
    const { pose, life } = this;
    const me: Body = {
      x: this.x, y: this.y, z: pose?.z, dir: this.dir, step: this.walking || this.passage ? Math.floor(this.walked / 9) % 4 : 0,
      cut: pose?.cut, asleep: Boolean(pose?.asleep), blink: 0, style: this.style, swing: this.swing, frog: this.frog, hop: this.hop, said: this.said, flying: this.flying, big: this.big > 0, drop: this.drop,
      glide: this.shift ? { x: this.shift.x, y: this.shift.y, k: ease(Math.min(1, this.shift.t / SETTLE)), down: this.shift.down } : undefined,
    };
    const everyone = [...this.crowd.in(world.name), me];
    [...world.things, ...everyone.flatMap((body) => this.figures(body))].sort((a, b) => a.y - b.y).forEach((t) => t.draw(ctx, time));
    const [vw, vh] = [canvas.width / scale + 2, canvas.height / scale + 2];
    const inside = outdoors(world.name) ? 1 : 0.6;
    if (life.dusk) px(ctx, `rgb(255 130 90 / ${life.dusk * 0.14 * inside})`, cx - 1, cy - 1, vw, vh);
    if (life.night) px(ctx, `rgb(38 40 120 / ${life.night * 0.42 * inside})`, cx - 1, cy - 1, vw, vh);
    world.over.forEach((draw) => draw(ctx, time));
    const dark = Math.max(life.night, life.dusk * 0.6);
    if (dark > 0.05) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = dark;
      for (const { x, y, r, on } of world.glow) {
        if (!on() || x + r < cx || x - r > cx + vw || y + r < cy || y - r > cy + vh) continue;
        const wide = r * (1 + Math.sin(time * 5 + x) * 0.02);
        ctx.drawImage(lamplight(r * scale), x - wide, y - wide, wide * 2, wide * 2);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    for (const b of this.bits) {
      const [x, y] = [this.snap(b.x), this.snap(b.y)];
      if (b.art) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.round((b.t * b.vx) / 12) * (Math.PI / 8)); ctx.drawImage(b.art, -6, -5); ctx.restore(); continue; }
      if (b.size) { px(ctx, b.color, x, y, b.size, b.size); continue; }
      px(ctx, b.color, x - 3, y - 2, 3, 3); px(ctx, b.color, x + 1, y - 2, 3, 3); px(ctx, b.color, x - 3, y, 7, 1); px(ctx, b.color, x - 2, y + 1, 5, 1); px(ctx, b.color, x - 1, y + 2, 3, 1); px(ctx, b.color, x, y + 3);
    }
    for (const { item, from, t } of this.pops) {
      const k = calm.matches ? 1 : glide(Math.min(1, t / 0.35));
      const x = from[0] + (this.x - from[0]) * k;
      const y = from[1] + (this.y - 52 - from[1]) * k - Math.sin(k * Math.PI) * 14;
      ctx.drawImage(icon(item), this.snap(x - 8), this.snap(y - 8));
    }
    const sleepers = everyone.filter((body) => body.asleep && !body.glide && (body.cut || body.drop > STILL + 0.3)).flatMap((body) => {
      const perch = body !== me || this.perched === 1 ? perchOf(body) : null;
      return [[body.x + 14, body.y - 34, 0], ...(perch ? [[perch.x + 10, perch.y - 22, 0.17]] : [])];
    });
    for (const [sx, sy, late] of sleepers) for (let i = 0; i < 3; i++) {
      const k = (time * 0.6 + i / 3 + late) % 1;
      const [x, y] = [Math.round(sx + k * 10), Math.round(sy - k * 18)];
      const s = 3 + i;
      px(ctx, '#fffaf0', x, y, s, 1); px(ctx, '#fffaf0', x, y + s - 1, s, 1); for (let j = 1; j < s - 1; j++) px(ctx, '#fffaf0', x + s - 1 - j, y + j);
    }
    if (this.worried && this.drop < 99) this.ask("What's wrong?", this.frog.x, this.frog.y - 46);
    if (this.meet?.act?.frog.heart) this.bubble(this.frog.x, this.frog.y - 34, 'heart');
    for (const body of everyone) if (body.said) this.bubble(body.x, body.y - 47 - (body.flying ? HEIGHT : 0) - (calm.matches ? 0 : 4 * (1 - glide(Math.min(1, body.said.t / 0.2)))), body.said.what);
    if (this.offered && !this.offered.cell && this.offered.marker[1] > -99) {
      const [mx, my] = this.offered.marker;
      this.bubble(mx, Math.max(cy + 9, my - 8) + this.snap(Math.sin(time * 4) * 1.5), 'heart');
    }
    if (this.night) {
      const t = this.night.t;
      const shut = Math.max(0, Math.min(1, t < 2 ? (t - 0.7) / 0.7 : (3 - t) / 0.8));
      px(ctx, `rgb(30 26 66 / ${ease(shut)})`, cx - 1, cy - 1, vw, vh);
    }
    this.curtain();
  }

  private figures({ x: atX, y: atY, z, dir, step, cut: legs, asleep, blink, style, swing, frog, hop, flying, big, drop, glide: move }: Body): Thing[] {
    const fallen = asleep && !legs ? faint(calm.matches ? 99 : drop) : null;
    const x = atX + (move ? move.x * (1 - move.k) : 0);
    const y = atY + (move ? move.y * (1 - move.k) - Math.sin(move.k * Math.PI) * 9 : 0);
    const cut = fallen ? 42 - Math.round(fallen.sink) : move && move.k < 0.8 ? 42 : legs || 42;
    const shut = fallen ? fallen.shut : asleep && !move;
    const mine = frog === this.frog;
    if (legs === HIDING) return [{ y: z ?? y, draw: (ctx, time) => drawHiding(ctx, x, y, mine ? this.hidden : 9, style, DRESSES[style.dress] ?? DRESSES[0], time, calm.matches) }];
    const out = mine && this.leapt < LEAP && !calm.matches ? 1 - this.leapt / LEAP : 0;
    const up = mine ? this.lifted : flying ? HEIGHT : 0;
    const beat = (frog.walked % HOP) / HOP;
    const act = mine ? this.meet?.act : null;
    const lift = act ? this.snap(act.frog.lift) : calm.matches ? 0 : this.snap(Math.sin(beat * Math.PI) * 8 + Math.abs(Math.sin((hop / 0.5) * Math.PI * 2)) * 7);
    const perch = mine ? this.perch : perchOf({ x: atX, y: atY, z: z ?? atY, cut: legs, asleep });
    const near = perch ? (mine ? ease(this.perched) : 1) : 0;
    const squash = act ? Number(act.frog.lift > 6) : !beat || calm.matches ? 0 : beat < 0.12 || beat > 0.88 ? -1 : beat < 0.55 ? 1 : 0;
    return [
      {
        y: (move ? Math.max(z ?? atY, atY + move.y) + 1 : z ?? y) + (flying ? 60 : 0),
        draw: (ctx, time) => {
          const behind = swing?.dir === 'up';
          const [sx, sy] = [this.snap(x), this.snap(y - (act?.jump ?? 0) - out * 30 - Math.sin(out * Math.PI) * 26 - (up > 0.5 ? up + (calm.matches ? 0 : Math.sin(time * 5) * 1.5) : 0))];
          const pace = swing ? 1 : flying ? 0 : step;
          if (up > 0.5) { ctx.fillStyle = 'rgb(70 30 70 / .22)'; ctx.fillRect(this.snap(x) - 6, this.snap(y) - 2, 12, 3); }
          if (swing && behind) this.tool(ctx, swing, x, y);
          ctx.save();
          ctx.translate(sx, sy);
          if (fallen) {
            const wide = 8 + Math.round(fallen.over * 12);
            ctx.fillStyle = 'rgb(70 30 70 / .22)';
            ctx.fillRect(-wide, -2, wide * 2, 4);
            ctx.translate(-20 * fallen.over, -4 * fallen.over + fallen.sink - fallen.bump);
            ctx.rotate(fallen.angle);
          }
          drawWear(ctx, style.wear, dir, pace, cut, time, 'back', flying);
          drawArtist(ctx, 0, 0, dir, pace, shut || act?.shut || (time + blink) % 4.1 < 0.13, DRESSES[style.dress] ?? DRESSES[0], cut, up < 0.5 && !fallen);
          drawWear(ctx, style.wear, dir, pace, cut, time, 'front', flying);
          ctx.restore();
          if (swing && !behind) this.tool(ctx, swing, x, y);
        },
      },
      ...(legs === BATH && !move ? [{ y: (z ?? y) + 2, draw: (ctx: Ctx, time: number) => { drawFoam(ctx, atX, atY - 39, 5); drawBubbles(ctx, atX + 10, atY, time, calm.matches); } }] : []),
      {
        y: near > 0.5 ? perch!.z : frog.y,
        draw: (ctx, time) => {
          if (act && !act.frog.here) return;
          const [fx, fy] = [frog.x + ((perch?.x ?? 0) - frog.x) * near, frog.y + ((perch?.y ?? 0) - frog.y) * near - Math.sin(near * Math.PI) * 24];
          const dozing = asleep && near === 1;
          const puff = dozing && !calm.matches && Math.sin(time * 1.7) > 0 ? 1 : squash;
          ctx.save();
          ctx.translate(this.snap(fx + out * 24), this.snap(fy - out * 34 - Math.sin(out * Math.PI) * 32));
          if (big) ctx.scale(2.4, 2.4);
          drawCritter(ctx, style.wear.includes('goldfrog') ? 'goldfrog' : 'frog', 0, 0, near ? 'down' : frog.dir, puff, near ? 0 : lift, dozing || act?.hugging || (time + blink) % 3.4 < 0.13);
          if (legs === BATH && near === 1) drawFoam(ctx, 0, -24, 3);
          drawFrogWear(ctx, style.wear, 0, -20 - (near ? 0 : lift) - puff * 2);
          if (act?.hugging) blobs(ctx, [[-5, -13, 5, 1, '#f3cbaa']]);
          ctx.restore();
        },
      },
    ];
  }

  private ask(text: string, x: number, y: number) {
    const { ctx } = this;
    const half = Math.ceil(textWidth(text) / 2) + 5;
    const [cx, cy] = [this.snap(x), this.snap(y)];
    px(ctx, LINE, cx - half, cy - 1, half * 2, 15); px(ctx, LINE, cx - half + 1, cy - 2, half * 2 - 2, 17); px(ctx, '#fffaf0', cx - half + 1, cy - 1, half * 2 - 2, 15); px(ctx, LINE, cx - 1, cy + 14, 3, 3);
    pixelText(ctx, text, cx, cy + 3, '#7a1f45');
  }

  private bubble(x: number, y: number, what: Emote) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(this.snap(x), this.snap(y));
    px(ctx, LINE, -7, -7, 15, 12);
    px(ctx, LINE, -6, -8, 13, 14);
    px(ctx, '#fffaf0', -6, -7, 13, 12);
    px(ctx, LINE, -1, 6, 3, 2);
    EMOTES[what]?.(ctx, 0, 0);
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
  let got = 0;
  const pixels = await loadPixels(data.pieces, () => hooks.loaded?.(++got / (data.pieces.length + 1)));
  const inside = buildHome(data, pixels, life);
  const walker = { x: 0, y: 0 };
  const garden = buildYard(data, pixels, life, walker);
  const shop = buildGiftShop(data, pixels, life);
  const farm = buildFarm(life, walker);
  const gallery = buildGallery(data, pixels, life);
  const cafe = buildCafe(life, data, pixels);
  const { world: dock, spin } = buildDock(data, pixels, life, hooks);
  const wanted = inside.spots.find((s) => s.piece?.id === at);
  const game = new Game(canvas, wanted ? inside : garden, life, hooks, 1, wanted && [wanted.x, wanted.y]);
  Object.defineProperties(walker, { x: { get: () => game.at.x }, y: { get: () => game.at.y } });
  game.places = { garden, inside, shop, farm, cafe, dock, gallery };
  const greeting = !wanted && game.introduce();
  life.gave = (item, at) => { game.burst('heart', at[0], at[1], 8); game.burst('spark', at[0], at[1], 8); play('pick'); game.hooks.did?.(`gave_${item}`); };
  life.farm.worked = (role, cells) => game.place === 'farm' && role !== 'sell' && cells.slice(0, 4).forEach((cell) => game.puff(role, cell));
  const slept = life.idle;
  const begin = () => {
    if (live) game.join(live, !wanted && !greeting);
    game.start();
    if (slept > 5) game.catchUp(slept);
  };
  hooks.loaded?.(1);
  addEventListener('pagehide', () => life.save());
  addEventListener('storage', (e) => e.key === KEY && life.reload());
  addEventListener('pageshow', (e) => e.persisted && life.reload());
  const trips = () => [garden, gallery, farm, shop, dock, cafe, inside].flatMap((world) => world.zones.map(({ title, icon: art = 'frame', x, y, w, h }) => ({ title, art, go: () => game.visit(world.name, x + w / 2, y + Math.min(h - 10, h * 0.62)) })));
  return { game, life, spin, begin, trips, greeting, pieces: data.pieces };
}
