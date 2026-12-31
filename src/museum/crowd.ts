import { facing, type Dir } from './art';
import type { Act } from './meet';
import type { Perch } from './poses';
import type { Emote, Place, Stance, Style, Visitor } from './wire';

export const ALONE: Place[] = ['farm', 'gallery'];
export const HOP = 20;
export const LEASH = 30;
export const SWING = 0.24;
const LAG = 0.3;
const JUMP = 90;

export interface Pet { x: number; y: number; dir: Dir; walked: number; still: number; trail: [number, number][] }
export interface Swing { t: number; tool: string; dir: Dir }
export interface Said { what: Emote; t: number }
// What only her own picture needs, never a visitor's.
export interface Mine { hidden: number; leapt: number; lifted: number; perch: Perch | null; perched: number; act: Act | null }
export interface Body {
  x: number; y: number; z?: number; dir: Dir; step: number; cut?: number; asleep: boolean; blink: number;
  style: Style; swing: Swing | null; frog: Pet; hop: number; said: Said | null; flying: boolean; big?: boolean;
  drop: number; glide?: { x: number; y: number; k: number; down: boolean }; mine?: Mine;
}

export const newPet = (x: number, y: number, dir: Dir, dx = -17, dy = 13): Pet => ({ x: x + dx, y: y + dy, dir, walked: 0, still: 0, trail: [[x, y]] });

export function followPet(pet: Pet, x: number, y: number, speed: number, hurry: number, dt: number) {
  const { trail } = pet;
  const [lx, ly] = trail[trail.length - 1];
  if (Math.hypot(x - lx, y - ly) > 2) trail.push([x, y]);
  let slack = -LEASH;
  let from: [number, number] = [pet.x, pet.y];
  for (const at of trail) { slack += Math.hypot(at[0] - from[0], at[1] - from[1]); from = at; }
  let move = Math.min(slack, speed * hurry * dt);
  if (move > 0.05) {
    pet.still = 0;
    pet.walked += move;
    while (move > 0 && trail.length) {
      const dx = trail[0][0] - pet.x;
      const dy = trail[0][1] - pet.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.5) pet.dir = facing(dx, dy);
      if (dist > move) { pet.x += (dx / dist) * move; pet.y += (dy / dist) * move; break; }
      [pet.x, pet.y] = trail[0];
      move -= dist;
      if (trail.length === 1) break;
      trail.shift();
    }
    return;
  }
  if (pet.walked % HOP) {
    const next = pet.walked + speed * dt;
    pet.walked = Math.floor(next / HOP) > Math.floor(pet.walked / HOP) ? 0 : next;
  }
  pet.still += dt;
  if (pet.still > 0.8) pet.dir = 'down';
}

class Guest implements Body {
  x: number; y: number; z?: number; dir: Dir; step = 0; cut?: number; asleep = false; blink = Math.random() * 4;
  swing: Swing | null = null; hop = 0; said: Said | null = null; glide?: Body['glide'];
  drop = 99;
  frog: Pet; style: Style; place: Place; seated = false; flying = false;
  private walked = 0;
  private ahead: { due: number; at: Stance }[] = [];

  constructor({ id: _, dress, wear, ...at }: Visitor) {
    this.style = { dress, wear };
    this.x = at.x; this.y = at.y; this.dir = at.dir; this.place = at.place;
    this.frog = newPet(at.x, at.y, at.dir);
    this.settle(at);
    this.drop = 99;
  }

  private settle(at: Stance) {
    this.x = at.x; this.y = at.y; this.dir = at.dir;
    this.seated = at.cut > 0;
    this.cut = at.cut || undefined;
    this.z = this.seated ? at.z : undefined;
    if (at.asleep && !at.cut && !this.asleep) this.drop = 0;
    this.asleep = at.asleep;
    this.flying = at.flying;
    if (at.place !== this.place) { this.place = at.place; this.frog = newPet(at.x, at.y, at.dir, 0, at.dir === 'up' ? LEASH : -LEASH); }
  }

  hear(at: Stance, now: number) {
    this.ahead.push({ due: now + LAG, at });
    if (this.ahead.length > 20) this.ahead.splice(0, this.ahead.length - 20);
  }

  update(dt: number, now: number, speed: number) {
    const [px, py] = [this.x, this.y];
    let next = this.ahead[0];
    while (next && next.due <= now) { this.settle(next.at); this.ahead.shift(); next = this.ahead[0]; }
    const left = next ? next.due - now : 0;
    if (next && next.at.place === this.place && !this.seated && !next.at.cut && Math.hypot(next.at.x - this.x, next.at.y - this.y) < JUMP) {
      const k = Math.min(1, dt / (left + dt));
      this.x += (next.at.x - this.x) * k;
      this.y += (next.at.y - this.y) * k;
      this.dir = next.at.dir;
      this.flying = next.at.flying;
    }
    const went = Math.hypot(this.x - px, this.y - py);
    this.walked += went;
    this.step = went > 0.05 ? Math.floor(this.walked / 9) % 4 : 0;
    this.drop += dt;
    if (this.swing && (this.swing.t += dt) > SWING) this.swing = null;
    if (this.said && (this.said.t += dt) > 2.4) this.said = null;
    followPet(this.frog, this.x, this.y, speed, went / dt > speed * 1.2 ? 2 : 1.35, dt);
  }
}

export class Crowd {
  private guests = new Map<string, Guest>();
  get size() { return this.guests.size; }

  fill(visitors: Visitor[]) { this.guests.clear(); visitors.forEach((v) => this.add(v)); }
  add(visitor: Visitor) { this.guests.set(visitor.id, new Guest(visitor)); }
  remove(id: string) { this.guests.delete(id); }
  clear() { this.guests.clear(); }
  get(id: string) { return this.guests.get(id); }
  // Everyone has their own farm, so nobody else is ever on yours.
  in(place: Place): Guest[] { return ALONE.includes(place) ? [] : [...this.guests.values()].filter((g) => g.place === place); }
  update(dt: number, now: number, speed: number) { for (const guest of this.guests.values()) guest.update(dt, now, speed); }
}
