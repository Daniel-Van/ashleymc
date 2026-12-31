import type { Dir } from './art';
import type { Companion } from './companion';
import type { Hooks } from './game';
import { view, type Door, type Player } from './kit';
import { play } from './sound';
import type { Point } from './walk';
import type { Emote } from './wire';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
const hops = (t: number, from: number, to: number, n: number, high: number) => (t > from && t < to ? Math.abs(Math.sin(((t - from) / (to - from)) * Math.PI * n)) * high : 0);

const HUG = 6.1;
const FRIENDS = 8.7;
const OFF = 10;
const LET_GO = 8.1;
const CHEEK = 14;

export interface Act {
  x: number; jump: number; dir: Dir; walking: boolean; shut: boolean; hugging: boolean;
  frog: { x: number; y: number; lift: number; dir: Dir; here: boolean; heart: boolean };
}

function actAt(t: number, edge: number): Act {
  const x = smooth((t - 5) / 0.45) * 8;
  const hugging = t >= HUG && t < LET_GO;
  const sway = hugging ? Math.round(Math.sin((t - HUG) * 6) * 1.4) : 0;
  const leap = clamp((t - 5.7) / (HUG - 5.7));
  const down = clamp((t - LET_GO) / 0.4);
  const arrive = clamp((t - 2) / 1.9);
  const [spot, beside] = [34, x + 27];
  const frogX = t < 5.7 ? edge + (spot - edge) * arrive : t < LET_GO ? spot + (x + CHEEK - spot) * leap + sway : x + CHEEK + (beside - x - CHEEK) * down;
  const held = t < LET_GO ? leap : 1 - down;
  return {
    x: x + sway, dir: t < 2.4 || t >= LET_GO + 0.3 ? 'down' : 'right', walking: t > 5 && t < 5.45, shut: hugging || (t > FRIENDS && t < 9.6), hugging,
    jump: hops(t, 0.5, 1.8, 3, 11) + hops(t, FRIENDS, 9.6, 2, 11) + (t > 3.95 && t < 4.25 ? Math.sin(((t - 3.95) / 0.3) * Math.PI) * 5 : 0),
    frog: {
      x: frogX, y: held ? 1 : 0, here: t >= 2, dir: t < LET_GO + 0.3 ? 'left' : 'down', heart: t > 4.3 && t < 5.6,
      lift: held * 7 + Math.sin(leap * Math.PI) * 20 + Math.sin(down * Math.PI) * 12 + hops(t, 2, 3.9, 6, 12) + hops(t, FRIENDS + 0.1, 9.7, 2, 13),
    },
  };
}

interface Her extends Pick<Player, 'burst'> {
  x: number;
  y: number;
  dir: Dir;
  walking: boolean;
  walked: number;
  readonly frog: Companion;
  readonly hooks: Hooks;
  emote(what: Emote): void;
  callFrog(dx: number, dy: number): void;
  approach(to: Point, dt: number): boolean;
}

const HOPS = [0.5, 0.93, 1.36, FRIENDS, FRIENDS + 0.45];
const LANDINGS = [1, 2, 3, 4, 5, 6].map((i) => 2 + i * (1.9 / 6));
const SQUEEZES = [HUG, HUG + 0.5, HUG + 1, HUG + 1.5];
const WADDLE = 39;

// The first time she and the frog meet, up to the front door.
export class Meeting {
  act: Act | null = actAt(-1, 0);
  private t = -2.3;
  private at: Point;

  constructor(private her: Her, readonly door: Door) {
    this.at = [door.land[0], door.land[1] + 34];
    [her.x, her.y] = this.at;
  }

  // True once they are at the door.
  update(dt: number) {
    const { her } = this;
    const { pet } = her.frog;
    const before = this.t;
    this.t += dt;
    if (this.t < OFF) {
      this.act = actAt(this.t, view.w / 2 + 30);
      const { x, dir, walking, frog } = this.act;
      her.x = this.at[0] + x;
      her.y = this.at[1];
      her.dir = dir;
      her.walking = walking;
      if (walking) her.walked += WADDLE * dt;
      Object.assign(pet, { x: this.at[0] + frog.x, y: this.at[1] + frog.y, dir: frog.dir, walked: 0 });
      this.cues(before);
      return false;
    }
    if (this.act) {
      this.act = null;
      her.dir = 'down';
      her.callFrog(pet.x - her.x, 0);
    }
    return her.approach(this.door.land, dt);
  }

  private cues(before: number) {
    const { her } = this;
    const { x, y } = her;
    const { pet } = her.frog;
    const past = (at: number) => before < at && this.t >= at;
    if (past(0.4)) her.emote('hi');
    for (const at of HOPS) if (past(at)) play('fly');
    for (const at of LANDINGS) if (past(at)) { play('step'); her.burst('dust', pet.x, pet.y, 3); }
    if (past(4.3)) play('soft');
    if (past(4.7)) her.emote('heart');
    if (past(5.7)) play('fly');
    if (past(HUG)) { play('morning'); her.burst('spark', x, y - 24, 20); }
    for (const at of SQUEEZES) if (past(at)) her.burst('heart', x, y - 40, 7);
    if (past(FRIENDS)) {
      her.burst('heart', x + 13, y - 44, 14);
      her.burst('spark', x + 13, y - 30, 20);
      play('jackpot');
      her.hooks.friends?.();
    }
  }
}
