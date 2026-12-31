import { T, type Spot, type World } from './kit';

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
