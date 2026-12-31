import type { Boost, Chore, CropId, Plot } from './garden';
import type { StickerId } from './gifts';

export const PING = 25;
export const DRESS_COUNT = 5;

export const PLACES = ['garden', 'inside', 'shop', 'farm', 'cafe', 'dock', 'gallery'] as const;
export type Place = (typeof PLACES)[number];
export type Emote = 'hi' | 'heart' | StickerId;

export const DRAW = { w: 32, h: 24, keep: 3 };
export const INKS = ['#fffaf4', '#4d3048', '#8b8494', '#c48f63', '#e8566d', '#ee9447', '#f7d154', '#86bc7c', '#3f7d55', '#8acad2', '#5b7fd0', '#36407f', '#b48ad8', '#f392a4', '#f3cbaa', '#8a573f'];
export const isDrawing = (v: unknown): v is string => typeof v === 'string' && v.length === DRAW.w * DRAW.h && /^[0-9a-f]+$/.test(v);
export interface Drawing { id: string; ink: string }
export interface Stance { place: Place; x: number; y: number; z: number; dir: 'up' | 'down' | 'left' | 'right'; walking: boolean; cut: number; asleep: boolean; flying: boolean }
export interface Style { dress: number; wear: string[] }
export interface Visitor extends Stance, Style { id: string }

export type Up =
  | { t: 'move'; at: Stance }
  | { t: 'style'; style: Style }
  | { t: 'emote'; what: Emote }
  | { t: 'lamp'; id: string; on: boolean }
  | { t: 'tend'; cell: string; chore: Chore; crop?: CropId; boost: Boost }
  | { t: 'draw'; ink: string };

export type Down =
  | { t: 'hello'; id: string; visitors: Visitor[]; plots: Record<string, Plot>; lit: string[]; drawings: Drawing[] }
  | { t: 'drawings'; all: Drawing[] }
  | { t: 'drew'; how: 'hung' | 'waiting' | 'soon' }
  | { t: 'join'; visitor: Visitor }
  | { t: 'leave'; id: string }
  | { t: 'move'; all: [id: string, at: Stance][] }
  | { t: 'style'; id: string; style: Style }
  | { t: 'emote'; id: string; what: Emote }
  | { t: 'lamp'; id: string; on: boolean }
  | { t: 'tend'; by: string; ok: boolean; cell: string; chore: Chore; crop?: CropId; plot: Plot | null };
