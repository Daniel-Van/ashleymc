export const CROPS = ['carrot', 'tulip', 'strawberry', 'tomato', 'pumpkin', 'sunflower', 'rice', 'melon', 'dragonfruit', 'starfruit', 'moonflower', 'goldlotus'] as const;
export type CropId = (typeof CROPS)[number];
export type Chore = 'dig' | 'plant' | 'water' | 'pick';
export interface Plot { crop?: CropId; stage: number; left: number; wet: boolean; pace?: number; auto?: boolean; gold?: boolean }
export interface Boost { pace: number; auto: boolean }

export interface Bed { cx: number; cy: number; w: number; h: number }
const lay = (spots: [cx: number, cy: number][]): Bed[] => spots.map(([cx, cy], i) => ({ cx, cy, ...(i ? i < 3 ? { w: 14, h: 5 } : { w: 11, h: i % 2 ? 7 : 6 } : { w: 8, h: 4 }) }));
export const BEDS = lay([[24, 46], [30, 54], [50, 54], [17, 54], [32, 65], [66, 54], [51, 65], [4, 54], [19, 65], [79, 54], [64, 65]]);
const OLD_BEDS = lay([[4, 14], [5, 29], [25, 29], [47, 17], [47, 28], [60, 17], [60, 28], [73, 17], [73, 28], [86, 17], [86, 28]]);
export const RIPE = 3;
export const TOP_PACE = 10;
const FALLOW = 600;
const REGROWS: CropId[] = ['strawberry', 'tomato', 'dragonfruit', 'starfruit'];
const STAGE: Record<CropId, number> = { carrot: 20, tulip: 40, strawberry: 80, tomato: 200, pumpkin: 400, sunflower: 800, rice: 1500, melon: 3000, dragonfruit: 6000, starfruit: 12_000, moonflower: 28_800, goldlotus: 57_600 };
export const growth = (crop: CropId) => STAGE[crop] * RIPE;

// What a crop adds to the farm level: the longer it takes to grow, the more it counts.
export const harvest = (crop: CropId) => (STAGE[crop] / 30) * (REGROWS.includes(crop) ? 0.4 : 1);

export const inSoil = (x: number, y: number) => BEDS.some(({ cx, cy, w, h }) => x >= cx && y >= cy && x < cx + w && y < cy + h);
export function replot(at: string) {
  const [x, y] = at.split(',').map(Number);
  const i = OLD_BEDS.findIndex(({ cx, cy, w, h }) => x >= cx && y >= cy && x < cx + w && y < cy + h);
  return i < 0 ? at : `${x - OLD_BEDS[i].cx + BEDS[i].cx},${y - OLD_BEDS[i].cy + BEDS[i].cy}`;
}
const stageTime = (plot: Plot) => (plot.crop ? STAGE[plot.crop] / (plot.pace ?? 1) : FALLOW);
const at = (plot: Plot, stage: number, wet: boolean): Plot => ({ ...plot, stage, wet, left: stageTime(plot) });
const bare = (): Plot => ({ stage: 0, left: FALLOW, wet: false });

export function tend(plot: Plot | undefined, chore: Chore, crop?: CropId, boost?: Boost): Plot | null {
  if (chore === 'dig') return plot ? null : bare();
  if (!plot) return null;
  if (chore === 'plant') return plot.crop || !crop ? null : at({ ...plot, crop, pace: boost?.pace ?? 1, auto: boost?.auto ?? false }, 0, boost?.auto ?? false);
  if (!plot.crop) return null;
  if (chore === 'water') return plot.wet || plot.stage >= RIPE ? null : at(plot, plot.stage, true);
  if (plot.stage < RIPE) return null;
  return REGROWS.includes(plot.crop) ? at({ ...plot, gold: undefined }, RIPE - 1, plot.auto ?? false) : bare();
}

const grow = (plot: Plot): Plot => at(plot, Math.min(RIPE, plot.stage + 1), Boolean(plot.auto) && plot.stage + 1 < RIPE);

// In the shared garden, bare soil left alone turns back to grass so there is always somewhere to dig.
export function age(plot: Plot, seconds: number): Plot | null {
  let now = plot;
  while (now.wet || !now.crop) {
    if (seconds < now.left) return { ...now, left: now.left - seconds };
    if (!now.crop) return null;
    seconds -= now.left;
    now = grow(now);
  }
  return now;
}
