import { glide, px, type Ctx } from './art';
import { CLOTHES } from './hamper';
import { icon } from './items';
import { CALM, type Player } from './kit';
import type { Point } from './walk';
import { POOP } from './washroom';

export type Burst = Parameters<Player['burst']>[0];
interface Bit { x: number; y: number; vx: number; vy: number; fall: number; t: number; color: string; size: number; art?: HTMLCanvasElement }
interface Pop { item: string; from: Point; t: number }
interface Kind { colors: string[]; up: number; fall: number; size: number; wide?: number; art?(): HTMLCanvasElement }

const KINDS: Record<Burst, Kind> = {
  dirt: { colors: ['#a57352', '#c99f75', '#8d5f45'], up: 60, fall: 260, size: 2 },
  cloth: { colors: [''], up: 125, fall: 190, size: 1, wide: 130, art: () => CLOTHES[Math.floor(Math.random() * CLOTHES.length)] },
  water: { colors: ['#b6e3e2', '#8acad2', '#e2f5f5'], up: 55, fall: 240, size: 2 },
  leaf: { colors: ['#86bc7c', '#b6dd90', '#669e70'], up: 20, fall: 70, size: 3 },
  heart: { colors: ['#ff7fa3', '#f9b7c1'], up: 26, fall: -10, size: 0 },
  spark: { colors: ['#fff1ab', '#ffffff', '#f9c8d1'], up: 45, fall: 60, size: 2 },
  dust: { colors: ['#fffaf0', '#e9ddcf', '#d8c9bd'], up: 16, fall: 6, size: 3 },
  coin: { colors: ['#efc04a', '#fff1ab', '#d39a2c'], up: 120, fall: 260, size: 3 },
  bubble: { colors: ['#ffffff', '#d5f0ee'], up: 22, fall: -20, size: 3 },
  poop: { colors: [''], up: 150, fall: 230, size: 1, wide: 190, art: () => POOP },
  muck: { colors: ['#7a4f35', '#9a6a48', '#8acad2'], up: 95, fall: 260, size: 3, wide: 90 },
};
const STARDUST = ['#fff1ab', '#f3a9c4', '#a9b8f2', '#ffffff'];

function drawHeart(ctx: Ctx, color: string, x: number, y: number) {
  px(ctx, color, x - 3, y - 2, 3, 3); px(ctx, color, x + 1, y - 2, 3, 3); px(ctx, color, x - 3, y, 7, 1);
  px(ctx, color, x - 2, y + 1, 5, 1); px(ctx, color, x - 1, y + 2, 3, 1); px(ctx, color, x, y + 3);
}

// Everything small that flies about: dust, hearts, coins, and what she picks up.
export class Sparks {
  private bits: Bit[] = [];
  private pops: Pop[] = [];

  get none() { return !this.bits.length && !this.pops.length; }

  pop(item: string, from: Point) { this.pops.push({ item, from, t: 0 }); }

  burst(kind: Burst, x: number, y: number, n = 6) {
    if (CALM.matches && kind !== 'heart') return;
    const { colors, up, fall, size, wide = 50, art } = KINDS[kind];
    for (let i = 0; i < n; i++) this.bits.push({
      art: art?.(), x: x + (Math.random() - 0.5) * 12, y: y + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * wide, vy: -up * (0.5 + Math.random() * 0.7), fall, t: 0, color: colors[i % colors.length], size,
    });
  }

  footstep(x: number, y: number, dx: number) {
    if (!CALM.matches) this.bits.push({ x: x + (Math.random() - 0.5) * 6, y, vx: -dx * 4, vy: -10, fall: 20, t: 0.35, color: 'rgb(255 250 230 / .7)', size: 2 });
  }

  stardust(x: number, y: number, dt: number) {
    if (Math.random() >= dt * 28) return;
    this.bits.push({ x: x + (Math.random() - 0.5) * 16, y: y - Math.random() * 22, vx: (Math.random() - 0.5) * 10, vy: 4, fall: 14, t: 0, color: STARDUST[Math.floor(Math.random() * 4)], size: 2 });
  }

  update(dt: number) {
    for (const pop of this.pops) pop.t += dt;
    this.pops = this.pops.filter((p) => p.t < 1);
    for (const b of this.bits) { b.t += dt; b.vy += b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    this.bits = this.bits.filter((b) => b.t < (b.art ? 1.1 : 0.75));
  }

  draw(ctx: Ctx, snap: (v: number) => number, hands: Point) {
    for (const b of this.bits) {
      const [x, y] = [snap(b.x), snap(b.y)];
      if (b.art) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.round((b.t * b.vx) / 12) * (Math.PI / 8));
        ctx.drawImage(b.art, -6, -5);
        ctx.restore();
      } else if (b.size) px(ctx, b.color, x, y, b.size, b.size);
      else drawHeart(ctx, b.color, x, y);
    }
    for (const { item, from, t } of this.pops) {
      const k = CALM.matches ? 1 : glide(Math.min(1, t / 0.35));
      const x = from[0] + (hands[0] - from[0]) * k;
      const y = from[1] + (hands[1] - from[1]) * k - Math.sin(k * Math.PI) * 14;
      ctx.drawImage(icon(item), snap(x - 8), snap(y - 8));
    }
  }
}
