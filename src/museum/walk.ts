import { T, type World } from './kit';

export type Point = [x: number, y: number];
export type Ground = Pick<World, 'cols' | 'rows' | 'solid'>;
type Fits = (x: number, y: number) => boolean;

const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function free({ cols, rows, solid }: Ground, x: number, y: number) {
  const cx = Math.floor(x / T);
  const cy = Math.floor(y / T);
  return cx >= 0 && cy >= 0 && cx < cols && cy < rows && !solid[cy * cols + cx];
}

export const lands = (ground: Ground, x: number, y: number) =>
  free(ground, x - 5, y) && free(ground, x + 5, y) && free(ground, x - 5, y - 4) && free(ground, x + 5, y - 4);

export function landing(ground: Ground, x: number, y: number, far: number): Point | null {
  for (let r = 0; r <= far; r += 4) for (let a = 0; a < 16; a++) {
    const [nx, ny] = [x + Math.cos((a / 8) * Math.PI) * r, y + Math.sin((a / 8) * Math.PI) * r];
    if (lands(ground, nx, ny)) return [nx, ny];
  }
  return null;
}

export const tileAt = ({ cols }: Ground, x: number, y: number) => Math.floor((y - 2) / T) * cols + Math.floor(x / T);

function clear([ax, ay]: Point, [bx, by]: Point, fits: Fits) {
  const far = Math.ceil(Math.hypot(bx - ax, by - ay) / 3);
  for (let i = 1; i <= far; i++) if (!fits(ax + ((bx - ax) * i) / far, ay + ((by - ay) * i) / far)) return false;
  return true;
}

// Every tile she can reach, up to the target, each with the tile it was reached from. Ends at the tile closest to the target.
function search({ cols, rows, solid }: Ground, from: number, cx: number, cy: number) {
  const came = new Int32Array(cols * rows).fill(-1);
  came[from] = from;
  const queue = [from];
  let best = from;
  let least = Infinity;
  for (const at of queue) {
    const ax = at % cols;
    const ay = (at - ax) / cols;
    const dist = (ax - cx) ** 2 + (ay - cy) ** 2;
    if (dist < least) { least = dist; best = at; }
    if (!dist) break;
    for (const [dx, dy] of WAYS) {
      const [nx, ny] = [ax + dx, ay + dy];
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const next = ny * cols + nx;
      if (solid[next] || came[next] >= 0) continue;
      if (dx && dy && (solid[ay * cols + nx] || solid[ny * cols + ax])) continue;
      came[next] = at;
      queue.push(next);
    }
  }
  return { came, best, reached: least === 0 };
}

export function findPath(ground: Ground, from: Point, to: Point, fits: Fits): Point[] {
  const { cols, rows } = ground;
  const start = tileAt(ground, ...from);
  const cx = Math.max(0, Math.min(cols - 1, Math.floor(to[0] / T)));
  const cy = Math.max(0, Math.min(rows - 1, Math.floor((to[1] - 2) / T)));
  const { came, best, reached } = search(ground, start, cx, cy);
  const steps: Point[] = [];
  for (let at = best; at !== start; at = came[at]) steps.push([(at % cols) * T + 8, Math.floor(at / cols) * T + 11]);
  steps.reverse();
  if (reached && fits(...to)) steps.splice(-1, 1, to);

  const path: Point[] = [];
  let corner = from;
  for (let i = 0; i < steps.length; i++) {
    while (i + 1 < steps.length && clear(corner, steps[i + 1], fits)) i++;
    path.push(steps[i]);
    corner = steps[i];
  }
  return path;
}
