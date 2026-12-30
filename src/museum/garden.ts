export const CROPS = ['carrot', 'tulip', 'strawberry', 'tomato', 'pumpkin', 'sunflower', 'rice', 'melon', 'dragonfruit', 'starfruit', 'moonflower', 'goldlotus'] as const;
export type CropId = (typeof CROPS)[number];
export type Chore = 'dig' | 'plant' | 'water' | 'pick';
export interface Plot { crop?: CropId; stage: number; left: number; wet: boolean; pace?: number; auto?: boolean; gold?: boolean }
export interface Boost { pace: number; auto: boolean }

export interface Bed { cx: number; cy: number; w: number; h: number }
const FIELD = [47, 60, 73, 86].flatMap((cx) => [[17, 7], [28, 6]].map(([cy, h]) => ({ cx, cy, w: 11, h })));
export const BEDS: Bed[] = [{ cx: 4, cy: 14, w: 8, h: 4 }, { cx: 5, cy: 29, w: 14, h: 5 }, { cx: 25, cy: 29, w: 14, h: 5 }, ...FIELD];
export const RIPE = 3;
export const TOP_PACE = 5;
const FALLOW = 600;
const REGROWS: CropId[] = ['strawberry', 'tomato', 'dragonfruit', 'starfruit'];
const STAGE: Record<CropId, number> = { carrot: 14, tulip: 16, tomato: 16, strawberry: 18, pumpkin: 20, sunflower: 24, rice: 26, melon: 32, dragonfruit: 36, starfruit: 44, moonflower: 52, goldlotus: 60 };

export const inSoil = (x: number, y: number) => BEDS.some(({ cx, cy, w, h }) => x >= cx && y >= cy && x < cx + w && y < cy + h);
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

export const grow = (plot: Plot): Plot => at(plot, Math.min(RIPE, plot.stage + 1), Boolean(plot.auto) && plot.stage + 1 < RIPE);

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
