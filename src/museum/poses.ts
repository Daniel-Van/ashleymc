import { ease } from './art';
import { BATH, BED } from './washroom';

export const HEIGHT = 16;

export interface Perch { x: number; y: number; z: number }
// The frog climbs into the bath and the bed with her.
export function perchOf({ x, y, z = y, cut }: { x: number; y: number; z?: number; cut?: number }): Perch | null {
  if (cut === BATH) return { x: x + 25, y: y - 7, z: z - 0.5 };
  if (cut === BED) return { x: x + 9, y: y + 19, z: z + 2 };
  return null;
}

// She sways, her knees give, she lands and bounces once.
export const [SWAY, BUCKLE, LAND, STILL] = [1, 1.35, 1.9, 2.4];
export function faint(t: number) {
  if (t < SWAY) return { angle: Math.sin(t * 7) * 0.1 * t, sink: 0, over: 0, bump: 0, shut: t % 0.5 > 0.28 };
  if (t < BUCKLE) {
    const k = ease((t - SWAY) / (BUCKLE - SWAY));
    return { angle: 0.06 + k * 0.08, sink: k * 7, over: 0, bump: 0, shut: true };
  }
  if (t < LAND) {
    const k = ((t - BUCKLE) / (LAND - BUCKLE)) ** 2;
    return { angle: 0.14 + (Math.PI / 2 - 0.14) * k, sink: 7 * (1 - k), over: k, bump: 0, shut: true };
  }
  const k = Math.min(1, (t - LAND) / (STILL - LAND));
  const bump = Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k);
  return { angle: Math.PI / 2 - bump * 0.16, sink: 0, over: 1, bump: bump * 6, shut: true };
}
