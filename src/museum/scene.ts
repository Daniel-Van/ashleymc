import { ease, glide, px, type Ctx } from './art';
import { drawBubble, drawCorners, drawSnore, drawWords } from './bubbles';
import type { Camera } from './camera';
import { middle } from './chores';
import type { Body } from './crowd';
import { figures } from './figures';
import { CALM, outdoors, view, type World } from './kit';
import type { Life } from './life';
import { lamplight } from './pace';
import { HEIGHT, STILL, perchOf } from './poses';
import type { Sparks } from './sparks';
import type { Point } from './walk';
import type { Place } from './wire';

const GROUND: Record<Place, string> = { garden: '#9dca86', farm: '#9dca86', inside: '#71a677', shop: '#b48ad8', cafe: '#c9566f', dock: '#8c5a4a', gallery: '#b5304c' };

export interface Scene {
  world: World;
  life: Life;
  camera: Camera;
  sparks: Sparks;
  time: number;
  // Everyone in the room, with her last.
  bodies: Body[];
  offer: { marker: Point; cell?: string } | null;
  worried: boolean;
  // Seconds since she fell asleep.
  slept: number | null;
}

function drawLamps(ctx: Ctx, { world, life, camera: { grain }, time }: Scene) {
  const dark = Math.max(life.night, life.dusk * 0.6);
  if (dark <= 0.05) return;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = dark;
  for (const { x, y, r, on } of world.glow) {
    if (!on() || x + r < view.x || x - r > view.x + view.w + 1 || y + r < view.y || y - r > view.y + view.h + 1) continue;
    const wide = r * (1 + Math.sin(time * 5 + x) * 0.02);
    ctx.drawImage(lamplight(r * grain), x - wide, y - wide, wide * 2, wide * 2);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

function drawSleepers(ctx: Ctx, { bodies, time }: Scene) {
  for (const body of bodies) {
    if (!body.asleep || body.glide || !(body.cut || body.drop > STILL + 0.3)) continue;
    drawSnore(ctx, body.x + 14, body.y - 34, time * 0.6);
    const perch = !body.mine || body.mine.perched === 1 ? perchOf(body) : null;
    if (perch) drawSnore(ctx, perch.x + 10, perch.y - 22, time * 0.6 + 0.17);
  }
}

function drawBubbles(ctx: Ctx, { camera: { snap }, bodies, offer, worried, time }: Scene) {
  const me = bodies[bodies.length - 1];
  const { frog } = me;
  if (worried && me.drop < 99) drawWords(ctx, "What's wrong?", frog.x, frog.y - 46, snap);
  if (me.mine?.act?.frog.heart) drawBubble(ctx, 'heart', frog.x, frog.y - 34, snap);
  for (const { said, x, y, flying } of bodies) {
    if (!said) continue;
    const rise = CALM.matches ? 0 : 4 * (1 - glide(Math.min(1, said.t / 0.2)));
    drawBubble(ctx, said.what, x, y - 47 - (flying ? HEIGHT : 0) - rise, snap);
  }
  if (offer && !offer.cell && offer.marker[1] > -99) {
    const [x, y] = offer.marker;
    drawBubble(ctx, 'heart', x, Math.max(view.y + 9, y - 8) + snap(Math.sin(time * 4) * 1.5), snap);
  }
}

export function drawScene(ctx: Ctx, scene: Scene) {
  const { world, life, camera, sparks, time, bodies, offer, slept } = scene;
  const { width, height } = ctx.canvas;
  const { grain, snap } = camera;
  const [x, y] = camera.corner();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  px(ctx, GROUND[world.name], 0, 0, width, height);
  ctx.setTransform(grain, 0, 0, grain, Math.round(-x * grain), Math.round(-y * grain));
  Object.assign(view, { x, y, w: width / grain + 1, h: height / grain + 1 });
  const tint = (color: string) => px(ctx, color, x - 1, y - 1, width / grain + 2, height / grain + 2);

  ctx.drawImage(world.base, 0, 0);
  world.under.forEach((draw) => draw(ctx, time));
  if (offer?.cell) drawCorners(ctx, ...middle(offer.cell), time);
  [...world.things, ...bodies.flatMap((body) => figures(body, snap))].sort((a, b) => a.y - b.y).forEach((thing) => thing.draw(ctx, time));

  const strength = outdoors(world.name) ? 1 : 0.6;
  if (life.dusk) tint(`rgb(255 130 90 / ${life.dusk * 0.14 * strength})`);
  if (life.night) tint(`rgb(38 40 120 / ${life.night * 0.42 * strength})`);
  world.over.forEach((draw) => draw(ctx, time));
  drawLamps(ctx, scene);

  const me = bodies[bodies.length - 1];
  sparks.draw(ctx, snap, [me.x, me.y - 52]);
  drawSleepers(ctx, scene);
  drawBubbles(ctx, scene);
  if (slept !== null) {
    const shut = Math.max(0, Math.min(1, slept < 2 ? (slept - 0.7) / 0.7 : (3 - slept) / 0.8));
    tint(`rgb(30 26 66 / ${ease(shut)})`);
  }
}
