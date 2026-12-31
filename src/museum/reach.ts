import type { Dir } from './art';
import { AHEAD } from './figures';
import { T, type Spot, type World } from './kit';
import { tileAt } from './walk';

const EXACT = 9;
const NEAR = 24;

export interface Sides { body: Set<number>; ring: Set<number> }

// The floor she can use a thing from: every free square that touches it, as long as she can walk there around the thing itself.
export function sidesOf({ cols, rows, solid }: Pick<World, 'cols' | 'rows' | 'solid'>, { x, y, hit: [hx, hy, hw, hh], piece, mine }: Pick<Spot, 'x' | 'y' | 'hit' | 'piece' | 'mine'>): Sides {
  const body = new Set<number>();
  const ring = new Set<number>();
  if (!hw) return { body, ring };
  const [left, right, top] = [Math.floor(hx / T), Math.floor((hx + hw - 1) / T), Math.max(0, Math.floor(hy / T))];
  const [sx, sy] = [Math.floor(x / T), Math.floor((y - 2) / T)];
  const free = (cx: number, cy: number) => cx >= 0 && cy >= 0 && cx < cols && cy < rows && !solid[cy * cols + cx];
  if (piece && !mine) {
    for (let cx = sx; cx >= left && free(cx, sy); cx--) ring.add(sy * cols + cx);
    for (let cx = sx; cx <= right && free(cx, sy); cx++) ring.add(sy * cols + cx);
    return { body, ring };
  }
  let bottom = Math.min(rows - 1, Math.floor((hy + hh - 1) / T));
  for (let more = 0; more < 5 && bottom < rows; more++, bottom++) {
    for (let cy = more ? bottom : top; cy <= bottom; cy++) for (let cx = left; cx <= right; cx++) if (!free(cx, cy)) body.add(cy * cols + cx);
    const seen = new Set([sy * cols + sx]);
    for (const at of seen) {
      const [cx, cy] = [at % cols, Math.floor(at / cols)];
      const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy]);
      if (beside.some(([nx, ny]) => body.has(ny * cols + nx))) ring.add(at);
      for (const [nx, ny] of beside) if (free(nx, ny) && ny >= top && nx >= left - 2 && nx <= right + 2 && ny <= Math.max(bottom, sy) + 2) seen.add(ny * cols + nx);
    }
    if (ring.size) break;
  }
  return { body, ring };
}

export function gap(at: number, cols: number, x: number, y: number) {
  const [left, top] = [(at % cols) * T, Math.floor(at / cols) * T];
  return Math.hypot(Math.max(left - x, 0, x - left - T), Math.max(top - y, 0, y - top - T));
}

interface Stood { x: number; y: number; dir: Dir; world: World }

// Finds what she can use from where she stands.
export class Reach {
  private sides = new Map<Spot, Sides>();

  constructor(private her: Stood) {}

  // Call when she changes rooms.
  reset() { this.sides.clear(); }

  private of(spot: Spot) {
    let sides = this.sides.get(spot);
    if (!sides) this.sides.set(spot, (sides = sidesOf(this.her.world, spot)));
    return sides;
  }

  beside(spot: Spot) { return this.of(spot).ring.has(tileAt(this.her.world, this.her.x, this.her.y)); }

  // Her exact spot wins, then what she is facing, then the closest spot, then anything she is standing next to.
  nearest(): Spot | null {
    const { x, y, dir, world } = this.her;
    const [fx, fy] = AHEAD[dir];
    const ahead = [9, 16].map((far) => tileAt(world, x + fx * far, y + fy * far));
    const rank = (spot: Spot): [number, number] | null => {
      const far = Math.hypot(spot.x - x, (spot.y - y) * 1.1);
      if (far < EXACT) return [0, far];
      const beside = this.beside(spot);
      const { body } = this.of(spot);
      if (beside && ahead.some((at) => body.has(at))) return [1, far];
      if (far < (spot.reach ?? NEAR)) return [2, far];
      if (!beside) return null;
      return [3, body.size ? Math.min(...[...body].map((at) => gap(at, world.cols, x, y - 2))) + far / 1000 : far];
    };
    let best: Spot | null = null;
    let least = [9, 0];
    for (const spot of world.spots) {
      const at = spot.off?.() ? null : rank(spot);
      if (at && (at[0] < least[0] || (at[0] === least[0] && at[1] < least[1]))) { least = at; best = spot; }
    }
    return best;
  }
}
