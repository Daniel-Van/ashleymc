import { kept } from './art';
import { sprite } from './kit';

// Screens faster than 60 a second skip some turns.
export const SHORTEST = 12;
const SLOW = 1 / 45;
const [SETTLE, WATCH] = [0.4, 0.8];
const LEAST = 2;

// Watches how fast the game runs. When a computer cannot keep up, the picture gets coarser,
// unless that does not help, as on a phone that saves its battery.
export class Pace {
  private limit = Infinity;
  private last = Infinity;
  private turns = 0;
  private spent = -SETTLE;
  private before = 0;
  private settled = false;

  grain(scale: number) { return Math.min(scale, this.limit); }

  slow(seconds: number, scale: number) {
    if (this.settled || seconds > 0.5) return false;
    this.spent += seconds;
    if (this.spent <= 0 || ++this.turns < 5 || this.spent < WATCH) return false;
    const each = this.spent / this.turns;
    this.turns = 0;
    this.spent = -SETTLE;
    if (this.before && each > this.before * 0.9) { this.limit = this.last; this.settled = true; return true; }
    this.before = 0;
    const now = this.grain(scale);
    if (each < SLOW || now <= LEAST) return false;
    this.before = each;
    this.last = this.limit;
    this.limit = Math.max(LEAST, Math.ceil(now / 2));
    return true;
  }
}

const lights = kept<HTMLCanvasElement>(12);
export const lamplight = (r: number) => lights(String(r), () => sprite(r * 2, r * 2, (c) => {
  const light = c.createRadialGradient(r, r, 1, r, r, r);
  light.addColorStop(0, 'rgb(255 190 100 / .42)');
  light.addColorStop(1, 'rgb(255 170 80 / 0)');
  c.fillStyle = light;
  c.fillRect(0, 0, r * 2, r * 2);
}));
