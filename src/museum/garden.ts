export const CROPS = ['strawberry', 'carrot', 'tomato', 'pumpkin', 'tulip'] as const;
export type CropId = (typeof CROPS)[number];
export type Chore = 'dig' | 'plant' | 'water' | 'pick';
export interface Plot { crop?: CropId; stage: number; left: number; wet: boolean }

export const SOIL = { cx: 4, cy: 14, w: 8, h: 4 };
export const RIPE = 3;
const STAGE = 16;
const FALLOW = 600;
const REGROWS: CropId[] = ['strawberry', 'tomato'];

export const inSoil = (cx: number, cy: number) => cx >= SOIL.cx && cy >= SOIL.cy && cx < SOIL.cx + SOIL.w && cy < SOIL.cy + SOIL.h;

export function tend(plot: Plot | undefined, chore: Chore, crop?: CropId): Plot | null {
  if (chore === 'dig') return plot ? null : { stage: 0, left: FALLOW, wet: false };
  if (!plot) return null;
  if (chore === 'plant') return plot.crop || !crop ? null : { crop, stage: 0, left: STAGE, wet: false };
  if (!plot.crop) return null;
  if (chore === 'water') return plot.wet || plot.stage >= RIPE ? null : { ...plot, left: STAGE, wet: true };
  if (plot.stage < RIPE) return null;
  return REGROWS.includes(plot.crop) ? { ...plot, stage: RIPE - 1, left: STAGE, wet: false } : { stage: 0, left: FALLOW, wet: false };
}

export const grow = (plot: Plot): Plot => ({ ...plot, stage: Math.min(RIPE, plot.stage + 1), left: STAGE, wet: false });

// In the shared garden, bare soil left alone turns back to grass so there is always somewhere to dig.
export function age(plot: Plot, seconds: number): Plot | null {
  if (plot.crop && !plot.wet) return plot;
  if (seconds < plot.left) return { ...plot, left: plot.left - seconds };
  return plot.crop ? grow(plot) : null;
}
