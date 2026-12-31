import { goldWorth } from './farm';
import type { Chore, CropId } from './garden';
import { T, type World } from './kit';
import type { Life } from './life';
import type { Burst } from './sparks';
import type { Point } from './walk';

export const TOOLS: Partial<Record<Chore, string>> = { dig: 'hoe', water: 'can' };
export const PUFFS: Record<Chore, Burst> = { dig: 'dirt', plant: 'dirt', water: 'water', pick: 'leaf' };
const BESIDE = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]];

const parse = (cell: string) => cell.split(',').map(Number) as Point;

export function middle(cell: string): Point {
  const [cx, cy] = parse(cell);
  return [cx * T + 8, cy * T + 8];
}

export function cellAt(world: World, x: number, y: number) {
  const [cx, cy] = [Math.floor(x / T), Math.floor(y / T)];
  return world.soil?.(cx, cy) ? `${cx},${cy}` : '';
}

// Works a plot, and with better tools the ones next to it that need the same. Gives back what the plot itself grew and any gold.
export function toil(life: Life, world: World, cell: string, chore: Chore, helped: (cell: string, crop: CropId | undefined) => void) {
  let gold = 0;
  const work = (at: string) => {
    const golden = life.plots[at]?.gold;
    const crop = life.work(at);
    if (golden && crop) gold += Math.round(goldWorth(life.level('golden')) * life.worth(crop));
    return crop;
  };
  const crop = work(cell);
  const [cx, cy] = parse(cell);
  for (const [ox, oy] of BESIDE.slice(0, life.level('wide') * 2)) {
    const next = `${cx + ox},${cy + oy}`;
    if (world.soil?.(cx + ox, cy + oy) && life.job(next)?.kind === chore) helped(next, work(next));
  }
  return { crop, gold };
}
