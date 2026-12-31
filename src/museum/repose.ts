import type { Companion } from './companion';
import type { Hooks } from './game';
import { FROG_LAG, HIDING, LEAP } from './hamper';
import { CALM, type Player, type Pose, type World } from './kit';
import type { Life } from './life';
import { LAND, SWAY } from './poses';
import { play } from './sound';
import { landing, lands } from './walk';
import { BATH } from './washroom';
import type { Dir } from './art';
import type { Emote, Place } from './wire';

export const SETTLE = 0.45;
const SLEEPY = 23 * 60;
const LAST_CALL = 24.9 * 60;
const PASS_OUT = 26 * 60;

interface Her extends Pick<Player, 'burst' | 'tell' | 'near'> {
  x: number;
  y: number;
  dir: Dir;
  readonly place: Place;
  readonly world: World;
  readonly places: Partial<Record<Place, World>>;
  readonly life: Life;
  readonly hooks: Hooks;
  readonly frog: Companion;
  emote(what: Emote): void;
  halt(): void;
  land(): void;
  callFrog(dx?: number, dy?: number): void;
  goHome(bed: Pose): void;
}

// Sitting, sleeping, hiding in the laundry, and falling over when it gets too late.
export class Repose {
  pose: Pose | null = null;
  // The jump into or out of a seat.
  shift: { x: number; y: number; t: number; down: boolean } | null = null;
  // Seconds in the hamper, since leaving it, and since she fell over.
  hidden = 0;
  leapt = 9;
  drop = 99;
  night: { t: number; slept: boolean } | null = null;
  private yawned = 0;

  constructor(private her: Her) {}

  get worried() { return Boolean(this.pose?.asleep && !this.pose.cut) && this.drop > LAND && !CALM.matches; }
  get leaping() { return this.pose?.cut === HIDING && this.hidden < 1 && !CALM.matches; }

  set(pose: Pose | null) {
    const { her } = this;
    const from = [her.x, her.y];
    const hiding = (pose ?? this.pose)?.cut === HIDING;
    if (this.pose?.cut === HIDING && !pose) this.leapt = 0;
    if (!pose && this.pose) [her.x, her.y] = this.pose.off;
    this.pose = pose;
    her.halt();
    if (pose) { her.x = pose.x; her.y = pose.y; her.dir = pose.dir; }
    const [x, y] = [from[0] - her.x, from[1] - her.y];
    const far = Math.hypot(x, y);
    this.shift = !CALM.matches && !hiding && far > 2 && far < 80 ? { x, y, t: 0, down: Boolean(pose) } : null;
  }

  private taken({ x, y }: Pose) {
    const taken = this.her.near(x, y, 4);
    if (taken) this.her.tell('Taken');
    return taken;
  }

  // She gets up on the side she got in from.
  private from(pose: Pose): Pose {
    const { x, y, world } = this.her;
    return lands(world, x, y) && Math.hypot(x - pose.x, y - pose.y) < 70 ? { ...pose, off: [x, y] } : pose;
  }

  rest(pose: Pose) {
    const { her } = this;
    if (this.taken(pose)) return;
    this.set(this.from(pose));
    if (her.near(pose.x, pose.y, 60)) her.life.secret('together');
    her.hooks.did?.(her.place === 'inside' ? 'rest' : 'rest_outside');
  }

  sleep(pose: Pose) {
    if (this.taken(pose) || !this.her.life.sleepy) return;
    this.set(this.from(pose));
    this.night = { t: CALM.matches ? 0 : -2.6, slept: false };
    play('soft');
  }

  hide(pose: Pose) {
    if (this.taken(pose)) return;
    this.set(pose);
    this.hidden = 0;
    this.her.hooks.did?.('hide');
    play('fly');
  }

  // From eleven she yawns, and at two in the morning she drops where she stands and wakes up in bed.
  drowse(busy: boolean) {
    const { her } = this;
    const { minute } = her.life.s;
    if (!her.hooks.day || busy || this.night || minute < SLEEPY) { this.yawned = Math.min(this.yawned, minute); return; }
    if (minute >= PASS_OUT) {
      const [x, y] = this.pose?.off ?? landing(her.world, her.x, her.y, 400) ?? [her.x, her.y];
      her.land();
      this.set({ x, y, z: y, dir: 'down', cut: 0, asleep: true, off: [x, y] });
      this.drop = CALM.matches ? 99 : 0;
      this.night = { t: CALM.matches ? -2 : -5.4, slept: false };
      return;
    }
    if (minute - this.yawned < 28) return;
    this.yawned = minute;
    her.emote('sleepy');
    her.tell(minute < LAST_CALL ? 'Feeling sleepy' : 'So sleepy. Find your bed');
  }

  slumber(dt: number) {
    const { night } = this;
    if (!night) return;
    night.t += dt;
    if (night.t > 1.5 && !night.slept) { night.slept = true; this.her.life.sleep(); this.wake(); }
    if (night.t > 3) { this.night = null; this.set(null); play('morning'); this.her.hooks.day?.(); }
  }

  private wake() {
    this.yawned = 0;
    const bed = this.her.places.inside?.bed;
    if (this.pose?.cut || !bed) return;
    this.set(null);
    this.her.goHome(bed);
    this.shift = null;
    this.her.frog.perched = 1;
  }

  settle(dt: number) {
    const { her } = this;
    if (her.frog.climb(this.pose, !this.shift, dt) && this.pose?.cut === BATH) {
      const { x, y } = her.frog.perch!;
      her.burst('water', x, y - 14, 8);
      her.burst('bubble', x, y - 16, 10);
      play('splash');
    }
    this.laundry(dt);
    this.fall(dt);
    if (this.shift && (this.shift.t += dt) > SETTLE) this.shift = null;
  }

  private fall(dt: number) {
    const { her } = this;
    const before = this.drop;
    this.drop += dt;
    const past = (at: number) => before < at && this.drop >= at;
    if (past(SWAY)) { her.frog.hop = 0.5; play('soft'); }
    if (past(LAND)) {
      her.burst('dust', her.x - 14, her.y - 2, 6);
      her.burst('dust', her.x + 16, her.y - 2, 8);
      her.frog.hop = 0.5;
      play('dig');
    }
  }

  // Clothes fly up when somebody lands in the hamper and again when they climb out.
  private laundry(dt: number) {
    const { her } = this;
    const before = this.hidden;
    const inside = this.pose?.cut === HIDING;
    if (inside) this.hidden += dt;
    const past = (at: number) => inside && before < at && this.hidden >= at;
    if (past(LEAP)) { her.burst('cloth', her.x - 6, her.y - 24, 9); play('dig'); play('page'); }
    if (past(LEAP + FROG_LAG)) { her.burst('cloth', her.x + 10, her.y - 24, 5); play('page'); }
    if (past(LEAP + 0.5)) play('pick');
    if (!this.leapt) {
      her.burst('cloth', her.x, her.y - 42, 11);
      her.burst('heart', her.x, her.y - 54, 3);
      play('page');
      play('soft');
      her.callFrog(-17, 6);
    }
    this.leapt += dt;
  }
}
