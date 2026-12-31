import { ease, facing, glide, type Dir } from './art';
import { Camera } from './camera';
import { PUFFS, TOOLS, cellAt, middle, toil } from './chores';
import { Companion } from './companion';
import { ALONE, Crowd, LEASH, SWING, type Body, type Said, type Swing } from './crowd';
import { AHEAD } from './figures';
import type { Chore } from './garden';
import { HIDING } from './hamper';
import { CALM, T, outdoors, type Door, type Panel, type Player, type Pose, type Spot, type World } from './kit';
import { DRINKS, ITEMS, short, type ItemId, type Life } from './life';
import type { Link } from './link';
import { Meeting } from './meet';
import { openHouse } from './online';
import { SHORTEST } from './pace';
import { HEIGHT } from './poses';
import { Reach } from './reach';
import { Repose, SETTLE } from './repose';
import { drawScene } from './scene';
import { cafeMusic, play } from './sound';
import { Sparks, type Burst } from './sparks';
import { findPath, landing, lands, type Point } from './walk';
import type { Emote, Place, Stance, Style } from './wire';

const LONGEST = 0.05;
const SPEED = 98;
const REACH = 27;
const FULL = 45;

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

interface Offer { label: string; marker: Point; run(): void; cell?: string; kind?: string }
interface Passage { t: number; from: Point; to: Point; enter(): Point; inside: boolean }

const labelOf = ({ label }: Spot) => (typeof label === 'string' ? label : label());
const between = ([ax, ay]: Point, [bx, by]: Point, k: number): Point => [ax + (bx - ax) * k, ay + (by - ay) * k];

export class Game implements Player {
  x = 0;
  y = 0;
  dir: Dir = 'down';
  places: Partial<Record<Place, World>> = {};
  keys = new Set<Dir>();
  paused = false;
  // The action button is held down, so the same chore goes on.
  holding = false;
  // Plays the first meeting faster.
  hurry = false;

  private ctx: CanvasRenderingContext2D;
  private camera: Camera;
  private sparks = new Sparks();
  readonly frog = new Companion();
  private crowd = new Crowd();
  private reach = new Reach(this);
  private repose = new Repose(this);
  private link: Link | null = null;

  walked = 0;
  walking = false;
  private path: Point[] = [];
  private goal: Spot | null = null;
  private pointer: { x: number; y: number; since: number; chore: boolean } | null = null;

  private offered: Offer | null = null;
  // Plots waiting for the same chore, and the one she worked last.
  private queue: string[] = [];
  private chore = '';
  private aim = '';
  private swing: Swing | null = null;

  private flying = false;
  private lifted = 0;
  private zoomies = 0;
  private said: Said | null = null;

  private zone = '';
  private leaving = false;
  private passage: Passage | null = null;
  private meeting: Meeting | null = null;

  private time = 0;
  private last = 0;
  private aged = 0;
  private frame = 0;
  private drawn = 0;
  private stood = '';

  constructor(canvas: HTMLCanvasElement, public world: World, readonly life: Life, readonly hooks: Hooks = {}, zoom = 1, at?: Point) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.camera = new Camera(canvas, this, zoom);
    [this.x, this.y] = at ?? world.start;
    this.callFrog();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    this.resize();
  }

  get place() { return this.world.name; }
  get idle() { return !this.walking && !this.path.length; }
  get style(): Style { return { dress: this.life.s.dress, wear: this.life.s.on }; }
  get canFly() { return this.life.on('wings'); }
  get canJump() { return this.life.on('charm'); }
  get airborne() { return this.flying; }

  start() {
    if (this.frame) return;
    this.last = performance.now();
    const loop = (now: number) => {
      this.frame = requestAnimationFrame(loop);
      if (now - this.last >= SHORTEST) this.tick(now);
    };
    this.frame = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private tick(now: number) {
    const gone = (now - this.last) / 1000;
    if (gone > 5) this.catchUp(Math.min(gone, this.life.idle));
    if (now - this.aged > 200) { this.aged = now; this.life.tickShared(now); }
    if (this.hooks.day) {
      const real = gone > 5 ? 0 : gone;
      this.life.farm.tick(real);
      this.life.collect(real);
    }
    this.last = now;
    // A slow computer takes several small turns, so the day passes and she walks at the same speed.
    for (let left = Math.min(0.2, gone); left > 0; left -= LONGEST) this.turn(Math.min(LONGEST, left), now);
    this.link?.stand(this.stance());
    this.link?.dress(this.style);
    const rest = this.paused ? 120 : this.still() ? 30 : 0;
    if (now - this.drawn >= rest) { this.drawn = now; this.render(); }
    if (!rest && this.camera.slow(gone)) this.resize();
  }

  private turn(dt: number, now: number) {
    this.time += dt;
    if (!this.paused && !this.meeting) this.life.tick(dt);
    this.repose.drowse(this.paused || this.leaving);
    this.update(dt);
    this.settle(dt);
    if (this.repose.worried) this.frog.fret(this.x, this.y, SPEED, this.repose.drop, dt);
    else if (!this.meeting?.act) this.frog.follow(this.x, this.y, SPEED, this.zoomies > 0 || this.flying ? 2.2 : 1.35, dt);
    this.crowd.update(dt, now / 1000, SPEED);
    this.twinkle(dt);
    this.camera.pan(dt, Boolean(this.pointer?.chore));
  }

  catchUp(seconds: number) {
    const frogs = this.life.farm.away(seconds);
    const prints = this.life.away(seconds);
    const coins = frogs + prints;
    this.life.changed();
    if (seconds > 60 && coins > 0) this.hooks.away?.(coins, [prints > 0 && 'prints', frogs > 0 && 'frogs'].filter(Boolean).join(' and '));
  }

  // Everything that runs its course by itself.
  private settle(dt: number) {
    this.repose.settle(dt);
    this.sparks.update(dt);
    this.frog.update(dt);
    this.zoomies = Math.max(0, this.zoomies - dt);
    this.lifted += ((this.flying ? HEIGHT : 0) - this.lifted) * (1 - Math.exp(-dt * 9));
    if (this.swing && (this.swing.t += dt) > SWING) this.swing = null;
    if (this.said && (this.said.t += dt) > 2.4) this.said = null;
    this.repose.slumber(dt);
  }

  private twinkle(dt: number) {
    if (CALM.matches) return;
    if (this.walking && this.style.wear.includes('stardust')) this.sparks.stardust(this.x, this.y - this.lifted, dt);
    for (const { x, y, step, flying, style } of this.crowd.in(this.place))
      if (step > 0 && style.wear.includes('stardust')) this.sparks.stardust(x, y - (flying ? HEIGHT : 0), dt);
  }

  // Wherever she fell asleep, she wakes up in her own bed.
  goHome(bed: Pose) {
    const home = this.places.inside!;
    if (this.world !== home) this.setWorld(home);
    this.repose.set(bed);
    this.camera.cut();
    this.callFrog(-17, 26);
  }

  private setWorld(world: World) {
    const { life, hooks } = this;
    this.world = world;
    this.reach.reset();
    life.onFarm = world.name === 'farm';
    life.inCafe = world.name === 'cafe';
    cafeMusic(life.inCafe);
    hooks.place?.(world.name);
    if (hooks.day) life.changed();
    if (world.name === 'farm') life.finish('farm');
    this.zone = '';
    if (world.name !== 'inside') this.shame();
    this.resize();
  }

  // She left the washroom without washing.
  private shame() {
    if (!this.life.dirty) return;
    this.life.dirty = false;
    this.tell('Disgusting.');
    this.frog.hop = 0.5;
    play('gurgle');
    this.hooks.did?.('unwashed');
  }

  halt() {
    this.path = [];
    this.goal = null;
    this.queue = [];
  }

  private go(door: Door) {
    const world = this.places[door.to];
    const other = world?.doors.find((d) => d.to === this.place);
    if (!world || !other) return;
    this.leaving = true;
    this.setFlying(false);
    this.setOffer(null);
    this.halt();
    play('door');
    this.dir = door.dir;
    const swap = () => {
      door.open = 0;
      other.open = 1;
      this.setWorld(world);
    };
    if (CALM.matches) {
      swap();
      [this.x, this.y] = other.land;
      this.callFrog();
      this.leaving = false;
      this.resize();
      return;
    }
    this.passage = {
      t: 0, from: [this.x, this.y], to: door.past, inside: false,
      enter: () => {
        [this.x, this.y] = other.past;
        swap();
        this.callFrog(0, door.dir === 'up' ? LEASH : -LEASH);
        return other.land;
      },
    };
  }

  private pass(passage: Passage, dt: number) {
    passage.t = Math.min(1, passage.t + dt / (passage.inside ? 0.8 : 0.62));
    const [x, y] = [this.x, this.y];
    [this.x, this.y] = between(passage.from, passage.to, passage.inside ? glide(passage.t) : passage.t);
    this.walked += Math.hypot(this.x - x, this.y - y);
    if (passage.t < 1) return;
    if (passage.inside) {
      this.passage = null;
      this.leaving = false;
      if (this.meeting) this.greeted();
      return;
    }
    const to = passage.enter();
    this.passage = { ...passage, t: 0, from: [this.x, this.y], to, inside: true };
  }

  visit(place: Place, x: number, y: number) {
    const world = this.places[place];
    if (!world || this.leaving || this.repose.night) return;
    this.repose.set(null);
    this.land();
    this.halt();
    if (world !== this.world) {
      for (const door of this.world.doors) door.open = 0;
      this.setWorld(world);
    }
    [this.x, this.y] = landing(world, x, y, 120) ?? world.start;
    this.dir = 'down';
    this.camera.cut();
    this.callFrog();
    this.burst('spark', this.x, this.y - 20, 24);
    play('teleport');
    this.hooks.did?.('teleport');
  }

  land() { this.setFlying(false); }

  private setFlying(on: boolean) {
    if (this.flying === on) return;
    this.flying = on;
    this.hooks.flight?.(on);
  }

  toggleFlight() {
    if (this.paused || this.leaving || this.repose.night || (!this.flying && !this.canFly)) return;
    if (!this.flying) {
      this.repose.set(null);
      this.path = [];
      this.setFlying(true);
      play('fly');
      this.burst('spark', this.x, this.y - 10, 10);
      this.hooks.did?.('fly');
      return;
    }
    const spot = landing(this.world, this.x, this.y, 40);
    if (!spot) { play('no'); this.tell('No room to land'); return; }
    this.path = [];
    [this.x, this.y] = spot;
    this.setFlying(false);
    play('soft');
  }

  near(x: number, y: number, far: number) { return this.crowd.in(this.place).some((guest) => guest.seated && Math.hypot(guest.x - x, guest.y - y) < far); }

  rest(pose: Pose) { this.repose.rest(pose); }
  sleep(pose: Pose) { this.repose.sleep(pose); }
  hide(pose: Pose) { this.repose.hide(pose); }

  party() {
    for (const [dx, dy] of [[-26, -30], [0, -46], [26, -30]]) {
      this.burst('spark', this.x + dx, this.y + dy, 14);
      this.burst('heart', this.x + dx, this.y + dy, 5);
    }
  }
  panel(name: Panel) { this.hooks.panel?.(name); }
  tell(text: string) { this.hooks.tell?.(text); }
  pop(item: string, from: Point) { this.sparks.pop(item, from); }
  burst(kind: Burst, x: number, y: number, n?: number) { this.sparks.burst(kind, x, y, n); }
  puff(kind: Chore, cell: string) { this.burst(PUFFS[kind], ...middle(cell), 3); }

  callFrog(dx?: number, dy?: number) { this.frog.call(this.x, this.y, this.dir, dx, dy); }

  petFrog() {
    const { x, y } = this.frog.pet;
    const grows = this.frog.pat(this.time);
    this.burst('heart', x, y - 26, 5);
    play('soft');
    this.hooks.did?.('pet_frog');
    this.life.repeat('frog', 'frog', 10);
    if (grows) this.bigFrog();
  }

  type(key: string) {
    const { part, whole } = this.frog.hear(key);
    if (whole) this.bigFrog();
    return part;
  }

  private bigFrog() {
    this.frog.grow();
    this.burst('spark', this.frog.pet.x, this.frog.pet.y - 20, 20);
    play('morning');
    this.life.secret('bigfrog');
  }

  act() {
    if (this.paused || this.leaving || this.repose.night || this.swing) return;
    this.offered?.run();
  }

  private use(spot: Spot) {
    if (!spot.use) { this.hooks.open?.(spot); return; }
    const label = labelOf(spot);
    spot.use(this);
    this.hooks.did?.(label);
  }

  private cellAt(x: number, y: number) { return this.flying ? '' : cellAt(this.world, x, y); }

  private work(cell: string) {
    const job = this.life.job(cell);
    if (!job) return;
    const { kind } = job;
    if (kind === 'dry') { this.queue = []; play('no'); this.tell('Fill the can at the pond or the barrel'); return; }
    const [x, y] = middle(cell);
    const [dx, dy] = [x - this.x, y - this.y + 4];
    if (Math.hypot(dx, dy) > 7) this.dir = facing(dx, dy);
    const { crop, gold } = toil(this.life, this.world, cell, kind, (other, extra) => {
      this.puff(kind, other);
      if (extra) this.pop(extra, middle(other));
    });
    this.chore = kind;
    this.swing = { t: 0, tool: TOOLS[kind] ?? '', dir: this.dir };
    play(kind);
    this.burst(PUFFS[kind], x, y, kind === 'plant' ? 3 : 7);
    if (crop) this.pop(crop, [x, y - 8]);
    if (gold) {
      this.life.earn(gold);
      this.burst('coin', x, y - 10, 30);
      play('gold');
      this.tell(`Golden harvest! +${short(gold)}`);
    }
    this.hooks.did?.(kind);
  }

  private eat() {
    const { life } = this;
    const food = life.s.held;
    if (ITEMS[food].kind !== 'food' || !life.take(food)) return;
    this.zoomies = FULL;
    this.burst('heart', this.x, this.y - 40, 6);
    this.tell('Yum. Quick feet!');
    play('eat');
    this.hooks.did?.('eat');
    life.s.tally[`ate-${food}`] = 1;
    const foods = (Object.keys(ITEMS) as ItemId[]).filter((id) => ITEMS[id].kind === 'food' && ITEMS[id].sell);
    if (foods.every((id) => life.s.tally[`ate-${id}`])) life.secret('chef');
  }

  press(clientX: number, clientY: number) {
    if (this.paused || this.leaving || this.repose.night) return;
    const { world, frog: { pet } } = this;
    const [x, y] = this.camera.toWorld(clientX, clientY);
    this.hooks.moved?.();
    this.pointer = { x: clientX, y: clientY, since: this.time, chore: false };
    if (this.repose.leaping) return;
    const cell = this.cellAt(x, y);
    if (this.repose.pose) this.repose.set(null);
    this.queue = [];
    if (Math.abs(x - pet.x) < 12 && y < pet.y + 3 && y > pet.y - 26 && !cell) { this.pointer = null; this.petFrog(); return; }
    if (this.flying) {
      this.path = [[Math.max(13, Math.min(world.cols * T - 13, x)), Math.max(25, Math.min(world.rows * T - 21, y + HEIGHT))]];
      return;
    }
    const job = cell && this.life.job(cell);
    if (job) {
      this.halt();
      this.chore = job.kind;
      this.queue = [cell];
      this.pointer.chore = true;
      return;
    }
    const spot = world.spots.find(({ off, hit: [hx, hy, hw, hh] }) => hw && !off?.() && x >= hx - 3 && x <= hx + hw + 3 && y >= hy - 3 && y <= hy + hh + 8);
    if (spot) this.goTo(this.closest(spot));
    else this.route(x, y);
  }

  // A thing can be used from several sides. Picks the side closest to her.
  private closest(spot: Spot) {
    const far = (s: Spot) => Math.hypot(s.x - this.x, s.y - this.y);
    return this.world.spots.filter((s) => s.hit[2] && !s.off?.() && s.hit.join() === spot.hit.join()).reduce((a, b) => (far(b) < far(a) ? b : a));
  }

  drag(clientX: number, clientY: number) {
    const { pointer } = this;
    if (!pointer) return;
    pointer.x = clientX;
    pointer.y = clientY;
    if (!pointer.chore) return;
    const cell = this.cellAt(...this.camera.toWorld(clientX, clientY));
    if (cell && !this.queue.includes(cell) && this.life.job(cell)?.kind === this.chore) this.queue.push(cell);
  }

  release() {
    if (this.steering) this.path = [];
    this.pointer = null;
  }

  private get steering() { return Boolean(this.pointer && !this.pointer.chore && this.time - this.pointer.since > 0.22); }

  goTo(spot: Spot) {
    if (this.repose.pose) this.repose.set(null);
    if (!spot.piece && this.reach.beside(spot)) {
      this.path = [];
      const [left, , wide] = spot.hit;
      this.dir = this.x < left ? 'right' : this.x > left + wide ? 'left' : spot.marker[1] > this.y ? 'down' : 'up';
      this.use(spot);
      return;
    }
    this.route(spot.x, spot.y);
    this.goal = spot;
    if (!this.path.length) this.arrive(spot);
  }

  private arrive(spot: Spot) {
    this.goal = null;
    if (Math.hypot(spot.x - this.x, spot.y - this.y) > 30) return;
    const [x, y] = spot.marker;
    this.dir = Math.abs(x - this.x) > 12 ? (x < this.x ? 'left' : 'right') : y > this.y ? 'down' : 'up';
    this.use(spot);
  }

  private fits = (x: number, y: number) => {
    const { cols, rows } = this.world;
    return this.flying ? x > 12 && y > 24 && x < cols * T - 12 && y < rows * T - 20 : lands(this.world, x, y);
  };

  private route(x: number, y: number) {
    this.goal = null;
    this.path = findPath(this.world, [this.x, this.y], [x, y], this.fits);
  }

  // Turns her the way she is going and returns how far she gets.
  private stride(dx: number, dy: number, dt: number) {
    const move = SPEED * (this.flying ? 1.9 : this.zoomies > 0 ? 1.45 : 1) * dt;
    const [side, tall]: [Dir | '', Dir | ''] = [dx ? (dx < 0 ? 'left' : 'right') : '', dy ? (dy < 0 ? 'up' : 'down') : ''];
    const slant = Math.min(Math.abs(dx), Math.abs(dy)) / Math.max(Math.abs(dx), Math.abs(dy));
    if (slant < 0.7 || (this.dir !== side && this.dir !== tall)) this.dir = (Math.abs(dx) > Math.abs(dy) ? side : tall) || 'down';
    const foot = Math.floor(this.walked / 18);
    this.walked += move;
    if (Math.floor(this.walked / 18) !== foot && !this.flying) {
      play('step');
      if (outdoors(this.place)) this.sparks.footstep(this.x, this.y, dx);
    }
    return move;
  }

  // Moves her towards a point. True once she is there.
  approach([x, y]: Point, dt: number) {
    const [dx, dy] = [x - this.x, y - this.y];
    const far = Math.hypot(dx, dy);
    const move = far > 0.01 ? this.stride(dx, dy, dt) : SPEED;
    this.walking = true;
    if (far <= move) return true;
    this.x += (dx / far) * move;
    this.y += (dy / far) * move;
    return false;
  }

  // Walks into walls at a slant and around corners instead of stopping dead.
  private slide(dx: number, dy: number, move: number) {
    const [nx, ny] = [this.x + dx * move, this.y + dy * move];
    let walked = false;
    if (dx && this.fits(nx, this.y)) { this.x = nx; walked = true; }
    if (dy && this.fits(this.x, ny)) { this.y = ny; walked = true; }
    if (walked || (dx && dy)) return walked;
    for (let off = 2; off <= 9; off++) for (const way of [-1, 1]) {
      const past: Point = dx ? [nx, this.y + off * way] : [this.x + off * way, ny];
      const aside: Point = dx ? [this.x, this.y + move * way] : [this.x + move * way, this.y];
      if (this.fits(...past) && this.fits(...aside)) { [this.x, this.y] = aside; return true; }
    }
    return false;
  }

  // The first visit: she says hi, the frog hops over, they hug, then walk in together.
  introduce() {
    const { life } = this;
    const door = this.world.doors.find((d) => d.to === 'inside');
    if (life.s.met || !door) return false;
    if (CALM.matches) {
      life.s.met = true;
      life.save();
      this.visit('inside', ...this.places.inside!.start);
      return false;
    }
    this.leaving = true;
    this.meeting = new Meeting(this, door);
    this.camera.cut();
    return true;
  }

  private greeted() {
    this.meeting = null;
    this.hurry = false;
    this.life.s.met = true;
    this.life.touch();
    this.hooks.met?.();
  }

  private update(dt: number) {
    for (const door of this.world.doors) {
      const near = Math.hypot(this.x - door.x, this.y - door.y) < 46;
      door.open += (Number(near) - door.open) * (1 - Math.exp(-dt * 11));
    }
    if (this.passage) { this.pass(this.passage, dt); return; }
    this.walking = false;
    if (this.meeting) { if (this.meeting.update(this.hurry ? dt * 4 : dt)) this.go(this.meeting.door); return; }
    if (this.repose.night) { this.setOffer(null); return; }
    if (this.paused || this.leaving) return;

    const [dx, dy] = this.heading();
    if (this.repose.pose && (dx || dy)) this.repose.set(null);
    if (!this.swing) {
      if (dx || dy) this.steer(dx, dy, dt);
      else if (this.path.length) this.followPath(dt);
      else if (this.queue.length) this.workQueue(this.queue[0]);
    }
    if (!this.paused) this.setOffer(this.lookAround());
    if (this.holding && !this.swing && this.offered?.kind === this.chore && this.offered.cell) this.offered.run();
    this.notice();
  }

  // Where the keys or a held finger point her.
  private heading(): Point {
    const down = (dir: Dir) => Number(this.keys.has(dir));
    const keyed: Point = [down('right') - down('left'), down('down') - down('up')];
    if (keyed[0] || keyed[1]) { this.queue = []; this.hooks.moved?.(); }
    else if (this.steering) {
      const [x, y] = this.camera.toWorld(this.pointer!.x, this.pointer!.y);
      if (Math.hypot(x - this.x, y - this.y) > 8) return this.repose.leaping ? [0, 0] : [x - this.x, y - this.y];
      this.path = [];
    }
    return this.repose.leaping ? [0, 0] : keyed;
  }

  private steer(dx: number, dy: number, dt: number) {
    this.path = [];
    this.goal = null;
    this.aim = '';
    const far = Math.hypot(dx, dy);
    const [wx, wy] = [dx / far, dy / far].map((way) => (Math.abs(way) < 0.12 ? 0 : way));
    this.walking = this.slide(wx, wy, this.stride(dx, dy, dt));
  }

  private followPath(dt: number) {
    const [next] = this.path;
    if (this.approach(next, dt)) { [this.x, this.y] = next; this.path.shift(); }
    if (!this.path.length && this.goal) this.arrive(this.goal);
  }

  private workQueue(cell: string) {
    const [x, y] = middle(cell);
    const kind = this.life.job(cell)?.kind;
    if (kind !== this.chore && kind !== 'dry') this.queue.shift();
    else if (Math.hypot(x - this.x, y + 4 - this.y) <= REACH) {
      this.queue.shift();
      this.aim = cell;
      this.work(cell);
    } else {
      this.route(x, y + 19);
      if (!this.path.length) this.queue.shift();
    }
  }

  // Which room she walked into, and whether she reached a door.
  private notice() {
    const { x, y, world } = this;
    const zone = world.name !== 'garden' && world.zones.find((z) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h);
    if (zone && zone.title !== 'Washroom') this.shame();
    if (zone && zone.title !== this.zone) { this.zone = zone.title; this.hooks.room?.(zone.title); }
    if (this.flying && !this.canFly) this.toggleFlight();
    const door = !this.flying && this.world.doors.find(({ rect: [dx, dy, w, h] }) => this.x > dx && this.x < dx + w && this.y > dy && this.y < dy + h);
    if (door) this.go(door);
  }

  private stance(): Stance {
    if (ALONE.includes(this.place)) return { place: 'farm', x: 100, y: 100, z: 0, dir: 'down', walking: false, cut: 0, asleep: false, flying: false };
    const tenth = (v: number) => Math.round(v * 10) / 10;
    const { pose } = this.repose;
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

  // So that people who arrive together do not stand inside each other.
  private scatter() {
    for (let i = 0; i < 20; i++) {
      const [x, y] = [this.x + (Math.random() - 0.5) * 90, this.y + (Math.random() - 0.5) * 40];
      if (!this.fits(x, y) || this.cellAt(x, y)) continue;
      [this.x, this.y] = [x, y];
      break;
    }
    this.callFrog();
  }

  join(url: string, spread: boolean) {
    if (spread) this.scatter();
    const game = this;
    this.link = openHouse(url, {
      crowd: this.crowd, life: this.life, sparks: this.sparks,
      get place() { return game.place; },
      tell: (text) => this.tell(text),
      company: (others, live) => this.hooks.company?.(others, live),
      arrived: () => { this.queue = []; },
    });
    this.link.begin(this.style, this.stance());
  }

  private lookAround(): Offer | null {
    const { x, y } = this;
    const { pose, leaping } = this.repose;
    const here: Point = [x, -99];
    if (this.flying) return { label: 'Land', marker: here, run: () => this.toggleFlight() };
    if (leaping) return null;
    if (pose) return { label: pose.cut === HIDING ? 'Hop out' : 'Get up', marker: here, run: () => this.repose.set(null) };
    const plot = this.plotAhead();
    if (plot) return plot;
    const near = this.reach.nearest();
    if (near) return { label: labelOf(near), marker: near.marker, run: () => this.use(near) };
    const { held } = this.life.s;
    const { kind, name } = ITEMS[held];
    if (kind !== 'food') return null;
    const drink = (DRINKS as readonly string[]).includes(held);
    return { label: `${drink ? 'Drink' : 'Eat'} ${name.toLowerCase()}`, marker: here, run: () => this.eat() };
  }

  private plotAhead(): Offer | null {
    const { x, y } = this;
    const [fx, fy] = AHEAD[this.dir];
    const [aimX, aimY] = this.aim ? middle(this.aim) : [0, 0];
    if (!this.cellAt(aimX, aimY) || Math.hypot(aimX - x, aimY + 4 - y) > REACH) this.aim = '';
    for (const cell of [this.aim, this.cellAt(x + fx * 13, y - 4 + fy * 13), this.cellAt(x, y - 3)]) {
      const job = cell && this.life.job(cell);
      if (job) return { label: job.label, marker: middle(cell), cell, kind: job.kind, run: () => this.work(cell) };
    }
    return null;
  }

  private setOffer(offer: Offer | null) {
    if (offer?.label !== this.offered?.label) this.hooks.offer?.(offer?.label ?? null);
    this.offered = offer;
  }

  // Nothing moves but the scenery, which looks the same at half the speed.
  private still() {
    const { pet, hop, big } = this.frog;
    const now = [...this.camera.corner(), this.x, this.y, pet.x, pet.y].join();
    const same = now === this.stood;
    this.stood = now;
    const busy = this.repose.night || this.passage || this.meeting || this.repose.shift || this.swing || this.flying || big || hop > 0 || this.repose.drop < 99;
    return same && !busy && this.sparks.none && !this.crowd.in(this.place).length;
  }

  private body(): Body {
    const { repose, frog } = this;
    const { pose, shift } = repose;
    return {
      x: this.x, y: this.y, z: pose?.z, dir: this.dir, step: this.walking || this.passage ? Math.floor(this.walked / 9) % 4 : 0,
      cut: pose?.cut, asleep: Boolean(pose?.asleep), blink: 0, style: this.style, swing: this.swing,
      frog: frog.pet, hop: frog.hop, big: frog.big, said: this.said, flying: this.flying, drop: this.repose.drop,
      glide: shift ? { x: shift.x, y: shift.y, k: ease(Math.min(1, shift.t / SETTLE)), down: shift.down } : undefined,
      mine: { hidden: repose.hidden, leapt: repose.leapt, lifted: this.lifted, perch: frog.perch, perched: frog.perched, act: this.meeting?.act ?? null },
    };
  }

  private resize() { if (this.camera.resize()) this.render(); }

  render() {
    const { world, life, camera, sparks, time, passage } = this;
    drawScene(this.ctx, {
      world, life, camera, sparks, time, bodies: [...this.crowd.in(world.name), this.body()],
      offer: this.offered, worried: this.repose.worried, slept: this.repose.night && this.repose.night.t,
    });
    camera.curtain(passage && (passage.inside ? passage.t : 1 - passage.t));
  }
}
