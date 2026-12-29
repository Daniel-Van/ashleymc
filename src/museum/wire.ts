import type { Chore, CropId, Plot } from './garden';

export const PING = 25;
export const LOOK_COUNT = 9;
export const DRESS_COUNT = 5;

export type Place = 'garden' | 'inside';
export type Emote = 'hi' | 'heart';
export interface Stance { place: Place; x: number; y: number; z: number; dir: 'up' | 'down' | 'left' | 'right'; walking: boolean; cut: number; asleep: boolean }
export interface Style { look: number; dress: number; bow: boolean }
export interface Visitor extends Stance, Style { id: string }

export type Up =
  | { t: 'move'; at: Stance }
  | { t: 'style'; style: Style }
  | { t: 'emote'; what: Emote }
  | { t: 'lamp'; id: string; on: boolean }
  | { t: 'tend'; cell: string; chore: Chore; crop?: CropId };

export type Down =
  | { t: 'hello'; id: string; visitors: Visitor[]; plots: Record<string, Plot>; lit: string[] }
  | { t: 'join'; visitor: Visitor }
  | { t: 'leave'; id: string }
  | { t: 'move'; all: [id: string, at: Stance][] }
  | { t: 'style'; id: string; style: Style }
  | { t: 'emote'; id: string; what: Emote }
  | { t: 'lamp'; id: string; on: boolean }
  | { t: 'tend'; by: string; ok: boolean; cell: string; chore: Chore; crop?: CropId; plot: Plot | null };
