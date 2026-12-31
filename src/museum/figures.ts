import { ease, type Ctx, type Dir } from './art';
import { blobs, drawArtist, drawCritter } from './critters';
import { HOP, SWING, type Body, type Swing } from './crowd';
import { HIDING, LEAP, drawHiding } from './hamper';
import { icon } from './items';
import { CALM, type Thing } from './kit';
import { DRESSES } from './life';
import { HEIGHT, faint, perchOf } from './poses';
import { BATH, drawBubbles, drawFoam } from './washroom';
import { drawFrogWear, drawWear } from './wear';

export type Snap = (v: number) => number;

export const AHEAD: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SHADE = 'rgb(70 30 70 / .22)';
const WHOLE = 42;

const dressOf = ({ style }: Body) => DRESSES[style.dress] ?? DRESSES[0];

// How far she still is from the edge of the hamper, from 1 to 0.
const leaping = ({ mine }: Body) => (mine && mine.leapt < LEAP && !CALM.matches ? 1 - mine.leapt / LEAP : 0);

function drawTool(ctx: Ctx, { t, tool, dir }: Swing, x: number, y: number, snap: Snap) {
  if (!tool) return;
  const k = CALM.matches ? 0.5 : Math.min(1, t / SWING);
  const [fx, fy] = AHEAD[dir];
  ctx.save();
  ctx.translate(snap(x + fx * 11 + (fx ? 0 : 7)), snap(y - 13 + fy * 5));
  ctx.scale(dir === 'left' ? -1 : 1, 1);
  ctx.rotate(tool === 'hoe' ? -1 + ease(k) * 1.9 : Math.sin(k * Math.PI) * 0.7);
  ctx.drawImage(icon(tool), -5, -13);
  ctx.restore();
}

function person(body: Body, x: number, y: number, snap: Snap): Thing {
  const { z, dir, step, asleep, blink, style, swing, flying, drop, mine, glide: move } = body;
  const fallen = asleep && !body.cut ? faint(CALM.matches ? 99 : drop) : null;
  const cut = fallen ? WHOLE - Math.round(fallen.sink) : move && move.k < 0.8 ? WHOLE : body.cut || WHOLE;
  const shut = fallen ? fallen.shut : asleep && !move;
  const act = mine?.act;
  const out = leaping(body);
  const up = mine ? mine.lifted : flying ? HEIGHT : 0;
  const aloft = up > 0.5;
  const pace = swing ? 1 : flying ? 0 : step;
  return {
    y: (move ? Math.max(z ?? body.y, body.y + move.y) + 1 : z ?? y) + (flying ? 60 : 0),
    draw(ctx, time) {
      const bob = CALM.matches ? 0 : Math.sin(time * 5) * 1.5;
      const top = y - (act?.jump ?? 0) - out * 30 - Math.sin(out * Math.PI) * 26 - (aloft ? up + bob : 0);
      if (aloft) { ctx.fillStyle = SHADE; ctx.fillRect(snap(x) - 6, snap(y) - 2, 12, 3); }
      if (swing?.dir === 'up') drawTool(ctx, swing, x, y, snap);
      ctx.save();
      ctx.translate(snap(x), snap(top));
      if (fallen) {
        const wide = 8 + Math.round(fallen.over * 12);
        ctx.fillStyle = SHADE;
        ctx.fillRect(-wide, -2, wide * 2, 4);
        ctx.translate(-20 * fallen.over, -4 * fallen.over + fallen.sink - fallen.bump);
        ctx.rotate(fallen.angle);
      }
      drawWear(ctx, style.wear, dir, pace, cut, time, 'back', flying);
      drawArtist(ctx, 0, 0, dir, pace, shut || act?.shut || (time + blink) % 4.1 < 0.13, dressOf(body), cut, up < 0.5 && !fallen);
      drawWear(ctx, style.wear, dir, pace, cut, time, 'front', flying);
      ctx.restore();
      if (swing && swing.dir !== 'up') drawTool(ctx, swing, x, y, snap);
    },
  };
}

function frogBeside(body: Body, snap: Snap): Thing {
  const { asleep, blink, style, frog, hop, big, mine } = body;
  const act = mine?.act;
  const bath = body.cut === BATH;
  const beat = (frog.walked % HOP) / HOP;
  const perch = mine ? mine.perch : perchOf(body);
  const near = perch ? (mine ? ease(mine.perched) : 1) : 0;
  const lift = act ? snap(act.frog.lift) : CALM.matches ? 0 : snap(Math.sin(beat * Math.PI) * 8 + Math.abs(Math.sin((hop / 0.5) * Math.PI * 2)) * 7);
  const squash = act ? Number(act.frog.lift > 6) : !beat || CALM.matches ? 0 : beat < 0.12 || beat > 0.88 ? -1 : beat < 0.55 ? 1 : 0;
  const out = leaping(body);
  const dozing = asleep && near === 1;
  return {
    y: near > 0.5 ? perch!.z : frog.y,
    draw(ctx, time) {
      if (act && !act.frog.here) return;
      const x = frog.x + ((perch?.x ?? 0) - frog.x) * near;
      const y = frog.y + ((perch?.y ?? 0) - frog.y) * near - Math.sin(near * Math.PI) * 24;
      const puff = dozing && !CALM.matches && Math.sin(time * 1.7) > 0 ? 1 : squash;
      const high = near ? 0 : lift;
      ctx.save();
      ctx.translate(snap(x + out * 24), snap(y - out * 34 - Math.sin(out * Math.PI) * 32));
      if (big) ctx.scale(2.4, 2.4);
      drawCritter(ctx, style.wear.includes('goldfrog') ? 'goldfrog' : 'frog', 0, 0, near ? 'down' : frog.dir, puff, high, dozing || act?.hugging || (time + blink) % 3.4 < 0.13);
      if (bath && near === 1) drawFoam(ctx, 0, -24, 3);
      drawFrogWear(ctx, style.wear, 0, -20 - high - puff * 2);
      if (act?.hugging) blobs(ctx, [[-5, -13, 5, 1, '#f3cbaa']]);
      ctx.restore();
    },
  };
}

// Somebody and their frog, as things to draw in the room.
export function figures(body: Body, snap: Snap): Thing[] {
  const { z, cut, style, mine, glide: move } = body;
  const x = body.x + (move ? move.x * (1 - move.k) : 0);
  const y = body.y + (move ? move.y * (1 - move.k) - Math.sin(move.k * Math.PI) * 9 : 0);
  if (cut === HIDING) return [{ y: z ?? y, draw: (ctx, time) => drawHiding(ctx, x, y, mine?.hidden ?? 9, style, dressOf(body), time, CALM.matches) }];
  const foam: Thing = { y: (z ?? y) + 2, draw(ctx, time) { drawFoam(ctx, body.x, body.y - 39, 5); drawBubbles(ctx, body.x + 10, body.y, time, CALM.matches); } };
  return [person(body, x, y, snap), ...(cut === BATH && !move ? [foam] : []), frogBeside(body, snap)];
}
