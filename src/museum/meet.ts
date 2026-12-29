import type { Dir } from './art';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
const hops = (t: number, from: number, to: number, n: number, high: number) => (t > from && t < to ? Math.abs(Math.sin(((t - from) / (to - from)) * Math.PI * n)) * high : 0);

export const HUG = 6.1;
export const FRIENDS = 8.7;
export const OFF = 10;
const LET_GO = 8.1;
const CHEEK = 14;

export interface Act {
  x: number; jump: number; dir: Dir; walking: boolean; shut: boolean; hugging: boolean;
  frog: { x: number; y: number; lift: number; dir: Dir; here: boolean; heart: boolean };
}

export function meeting(t: number, edge: number): Act {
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
