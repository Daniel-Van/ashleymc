import { pixelText, px, sheet, type Ctx, type Dir } from './art';
import { craftCorner } from './crafts';
import { LINE, blob, drawCritter } from './critters';
import { icon } from './items';
import { CALM, T, WALL, bench, box, downDoor, drawStrip, drawTiles, drawWall, frontDoor, heart, plant, shadow, show, sprite, stand, stool, type MuseumData, type Spot, type World } from './kit';
import type { Life } from './life';
import { LOTUS, LOTUS_JAR, SILVER_BOWL, TEMPLE_PRINT, drawGarland, drawKrama } from './lotus';
import { drawPerson, type Mood, type Who } from './people';
import { play } from './sound';
import type { Place } from './tale';
import { addWindow } from './window';

const ROOM = 30;
const COLS = 44;
const ROWS = 29;
const MID = 21 * T;
const NOOK = { x: 18 * T, top: 18 * T, foot: 23 * T, w: 25 * T, hooks: [340, 440, 540, 640] };
const HALL = 240;
const OUT: [number, number] = [MID, ROWS * T - 24];
const AISLE = 170;
const PACE = 62;
const GLASS = [262, 12, 190, 52] as const;
const PEOPLE: Who[] = ['Mina', 'Grace', 'Theo', 'Wren'];

interface Stand { at: [number, number]; dir: Dir; via?: [number, number][]; cut?: number; ask?: [number, number] }
const door: [number, number][] = [[HALL, AISLE], [HALL, 408], [MID, 408], OUT];
const sofa: [number, number][] = [[354, AISLE], [354, 146]];
const STANDS: Record<Place, Stand> = {
  counter: { at: [128, 112], dir: 'down', ask: [128, 156] },
  table: { at: [294, 146], dir: 'down', cut: 36, via: sofa, ask: [294, 174] },
  seat: { at: [328, 146], dir: 'down', cut: 36, via: sofa, ask: [328, 174] },
  close: { at: [299, 146], dir: 'right', cut: 36, via: sofa, ask: [298, 174] },
  closer: { at: [322, 146], dir: 'left', cut: 36, via: sofa, ask: [324, 174] },
  laptop: { at: [112, 200], dir: 'down', cut: 36, via: [[128, AISLE], [128, 200]], ask: [112, 229] },
  corner: { at: [422, 158], dir: 'down', cut: 36, via: [[396, AISLE], [396, 158]], ask: [422, 190] },
  order: { at: [196, 156], dir: 'up', via: [[196, AISLE]], ask: [212, 164] },
  beside: { at: [362, 152], dir: 'left', via: [[362, AISLE]], ask: [370, 166] },
  pane: { at: [428, 98], dir: 'up', via: [[380, AISLE], [380, 104]], ask: [408, 104] },
  arrive: { at: OUT, dir: 'up', via: door },
  street: { at: OUT, dir: 'down', via: door },
  out: { at: OUT, dir: 'down', via: door },
};
const gone = (place: Place) => place === 'out' || place === 'street';

class Walker {
  place: Place = 'out';
  x = OUT[0]; y = OUT[1]; dir: Dir = 'down'; walked = 0;
  private path: [number, number][] = [];
  get moving() { return this.path.length > 0; }
  get here() { return !gone(this.place) || this.moving; }

  sit(place: Place) { this.place = place; this.path = []; [this.x, this.y] = STANDS[place].at; this.dir = STANDS[place].dir; }
  go(place: Place) {
    if (place === this.place) return;
    const [from, to] = [STANDS[this.place], STANDS[place]];
    this.path = [...(this.moving ? [] : [...(from.via ?? [])].reverse()), ...(to.via ?? []), to.at];
    this.place = place;
  }
  step(dt: number) {
    let left = PACE * dt;
    this.walked += left;
    while (left > 0 && this.path.length) {
      const [dx, dy] = [this.path[0][0] - this.x, this.path[0][1] - this.y];
      const dist = Math.hypot(dx, dy);
      if (dist > 0.5) this.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      if (dist > left) { this.x += (dx / dist) * left; this.y += (dy / dist) * left; return; }
      [this.x, this.y] = this.path.shift()!;
      left -= dist;
      if (!this.path.length) this.dir = STANDS[this.place].dir;
    }
  }
}

const table = (w: number, cloth?: string) => sprite(w, 24, (c) => {
  px(c, LINE, w / 2 - 4, 10, 8, 14); px(c, '#a9744f', w / 2 - 3, 10, 6, 13); px(c, LINE, w / 2 - 9, 21, 18, 3); px(c, '#a9744f', w / 2 - 8, 21, 16, 2);
  px(c, LINE, 1, 0, w - 2, 12); px(c, LINE, 0, 1, w, 10); px(c, cloth ?? '#dba878', 1, 1, w - 2, 7); px(c, '#fff4d8', 2, 1, w - 4, 1); px(c, '#a9744f', 1, 8, w - 2, 2);
});
const mug = (c: Ctx, x: number, y: number, color: string, fill = '#7d5648') => { px(c, LINE, x - 4, y - 6, 8, 7); px(c, color, x - 3, y - 5, 6, 5); px(c, fill, x - 3, y - 5, 6, 1); px(c, LINE, x + 4, y - 5, 2, 4); };
const steam = (c: Ctx, x: number, y: number, t: number) => { for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; c.fillStyle = `rgb(255 255 255 / ${0.6 * (1 - k)})`; c.fillRect(Math.round(x + Math.sin(t * 2 + i * 2) * 1.5), Math.round(y - k * 11), 1, 3); } };

function counter() {
  return sprite(216, 60, (c) => {
    box(c, 0, 26, 216, 34, '#a9744f'); px(c, '#c48f63', 1, 37, 214, 2);
    for (let x = 8; x < 212; x += 13) { px(c, '#8d5f45', x, 40, 9, 17); px(c, '#b98256', x + 1, 41, 7, 15); }
    px(c, LINE, 0, 24, 216, 11); px(c, '#fff4d8', 1, 25, 214, 7); px(c, '#ecd3ac', 1, 32, 214, 2);
    box(c, 10, 0, 52, 27, '#c9566f'); px(c, '#e07f92', 11, 1, 50, 3); px(c, '#b9c4d8', 14, 7, 44, 5); px(c, '#4d3048', 14, 14, 44, 10);
    for (const x of [22, 44]) { px(c, '#b9c4d8', x - 3, 13, 8, 3); px(c, '#e6ecf5', x - 3, 13, 8, 1); px(c, '#8d5f45', x + 5, 14, 5, 2); mug(c, x + 1, 23, '#fffaf4'); }
    for (const [x, color] of [[18, '#8fd06f'], [24, '#f7d154'], [30, '#f28497']] as const) px(c, color, x, 9, 2, 1);
    heart(c, '#fffaf0', 50, 9);
    for (const [x, color] of [[14, '#fffaf4'], [23, '#9db8ec'], [32, '#fffaf4'], [41, '#f9b7c1'], [50, '#fffaf4']] as const) { px(c, LINE, x - 1, -5, 8, 6); px(c, color, x, -4, 6, 4); }
    box(c, 66, 9, 24, 17, '#7c83b8'); px(c, '#b6e3e2', 69, 12, 18, 6); px(c, '#4d3048', 69, 20, 18, 3);
    px(c, LINE, 150, 0, 58, 27); px(c, '#e3f1f2', 151, 1, 56, 24); px(c, '#fff4d8', 151, 12, 56, 2); px(c, '#fff4d8', 151, 23, 56, 2);
    ['croissant', 'muffin', 'cookie', 'cheesecake'].forEach((id, i) => c.drawImage(icon(id), 0, 0, 17, 17, 153 + i * 13, 1, 12, 12));
    ['macaron', 'numansom', 'croissant', 'numansom'].forEach((id, i) => c.drawImage(icon(id), 0, 0, 17, 17, 153 + i * 13, 12, 12, 12));
    c.fillStyle = 'rgb(255 255 255 / .35)'; for (let i = 0; i < 20; i++) c.fillRect(170 - Math.floor(i * 0.6), 2 + i, 4, 1);
    px(c, LINE, 150, 0, 58, 1);
    c.drawImage(SILVER_BOWL, 128, 13); c.drawImage(LOTUS, 129, 4);
  });
}

const LAPTOP = (lid: string) => sprite(24, 16, (c) => { box(c, 2, 0, 20, 14, lid); heart(c, '#fffaf0', 12, 6); px(c, LINE, 0, 13, 24, 3); px(c, '#b9c4d8', 1, 14, 22, 1); });

const BOARD = sprite(54, 48, (c) => {
  for (const x of [4, 45]) { px(c, LINE, x, 30, 5, 18); px(c, '#a9744f', x + 1, 30, 3, 17); }
  box(c, 0, 0, 54, 38, '#c48f63'); px(c, '#3d4a45', 3, 3, 48, 32);
  pixelText(c, 'LOCAL', 27, 8, '#fff4d8'); pixelText(c, 'ARTISTS', 27, 17, '#ffd95a'); heart(c, '#f392a4', 27, 28);
});

function localArtists(world: World, ctx: Ctx, life: Life, pieces: MuseumData['pieces'], pixels: Map<string, HTMLCanvasElement>, fill: (value: number, cx: number, cy: number, w: number, h: number) => void) {
  const { x, top, foot, w, hooks } = NOOK;
  drawWall(ctx, x, top, w, 'stone'); drawStrip(ctx, x / T - 1, top, foot);
  fill(1, x / T - 1, top / T, w / T + 1, WALL);
  px(ctx, '#d9a878', x, foot, w, (ROWS - 1) * T - foot);
  for (let y = foot; y < (ROWS - 1) * T; y += 8) { px(ctx, '#bd8a5e', x, y + 7, w, 1); for (let v = (y % 16 ? 40 : 12); v < w; v += 56) px(ctx, '#bd8a5e', x + v, y, 1, 7); }
  hooks.forEach((at, k) => {
    show(world, pieces, pixels, life, { x: at, top, wide: 76, high: 54, pick: () => life.s.day * hooks.length + k });
    px(ctx, LINE, at - 7, foot - 11, 15, 7); px(ctx, '#fffaf0', at - 6, foot - 10, 13, 5); px(ctx, '#b79c88', at - 4, foot - 8, 9, 1);
    world.glow.push({ x: at, y: top + 38, r: 50, on: () => true });
  });
  for (const at of [440, 566]) {
    world.things.push(bench(at - 24, 424, '#c9566f')); fill(1, Math.floor((at - 20) / T), 25, 3, 1);
    world.spots.push({ x: at, y: 440, hit: [at - 24, 408, 48, 18], label: 'Sit and look', marker: [at, 400], reach: 18, use(p) { p.rest({ x: at, y: 419, z: 425, dir: 'up', cut: 36, off: [at, 440] }); play('soft'); } });
  }
  world.things.push(stand(274, 392, BOARD)); fill(1, 16, 23, 3, 1);
}

export function buildCafe(life: Life, { pieces }: MuseumData, pixels: Map<string, HTMLCanvasElement>): World {
  const top = WALL * T;
  const [base, ctx] = sheet(COLS * T, ROWS * T);
  const world: World = {
    name: 'cafe', cols: COLS, rows: ROWS, solid: new Uint8Array(COLS * ROWS).fill(1), base, under: [], things: [], spots: [], over: [], glow: [], start: [MID, ROWS * T - 34],
    zones: [{ title: 'Café', icon: 'latte', x: T, y: top, w: (ROOM - 1) * T, h: NOOK.top - top }, { title: 'Local artists', icon: 'frame', x: NOOK.x, y: NOOK.foot, w: NOOK.w, h: (ROWS - 1) * T - NOOK.foot }], doors: [downDoor('garden', MID, ROWS)],
  };
  const fill = (value: number, cx: number, cy: number, w: number, h: number) => { for (let y = cy; y < cy + h; y++) for (let x = cx; x < cx + w; x++) world.solid[y * COLS + x] = value; };
  drawWall(ctx, 0, 0, COLS * T, 'green');
  px(ctx, '#b98256', 0, 50, COLS * T, 18); for (let x = 0; x < COLS * T; x += 12) px(ctx, '#a57048', x, 50, 1, 18); px(ctx, LINE, 0, 49, COLS * T, 1); px(ctx, '#dba878', 0, 50, COLS * T, 2);
  drawTiles(ctx, 0, top, COLS * T, (ROWS - WALL) * T, '#f6e7d2', '#e9c9ae', '#d8b596');
  fill(0, 1, WALL, COLS - 2, ROWS - WALL - 1);
  for (const x of [0, (COLS - 1) * T]) { px(ctx, LINE, x, 0, T, ROWS * T); px(ctx, '#f6dea9', x + 2, 0, T - 4, ROWS * T); px(ctx, '#d6b898', x + T - 5, 0, 3, ROWS * T); }

  box(ctx, 22, 8, 100, 40, '#c48f63'); px(ctx, '#3d4a45', 25, 11, 94, 34);
  ['latte', 'matcha', 'rosematcha', 'boba', 'icedcoffee'].forEach((id, i) => ctx.drawImage(icon(id), 0, 0, 17, 17, 31 + i * 17, 12, 15, 15));
  ['croissant', 'cheesecake', 'macaron', 'numansom'].forEach((id, i) => ctx.drawImage(icon(id), 0, 0, 17, 17, 31 + i * 17, 28, 15, 15));
  heart(ctx, '#f392a4', 106, 35);
  drawGarland(ctx, 26, 50, 92, 3);
  ctx.drawImage(TEMPLE_PRINT, 176, 12);
  addWindow(world, life, 612, 7, top, 'plain', () => ({ minute: life.tale.late ? Math.max(life.s.minute, 21 * 60) : life.s.minute, rain: life.tale.rain }));

  localArtists(world, ctx, life, pieces, pixels, fill);

  const [gx, gy, gw, gh] = GLASS;
  const people = new Map(PEOPLE.map((who) => [who, new Walker()]));
  let last = -9;
  const { tale } = life;
  const settle = (t: number) => {
    const dt = t - last;
    last = t;
    for (const [who, walker] of people) {
      const place = tale.where(who);
      if (dt > 1 || dt < 0 || CALM.matches) walker.sit(place);
      else { walker.go(place); walker.step(dt); }
    }
  };
  world.under.push((c, t) => {
    settle(t);
    const { rain } = tale;
    const dark = tale.late || life.night > 0.5;
    c.save(); c.beginPath(); c.rect(gx, gy, gw, gh); c.clip();
    px(c, dark ? '#4a568f' : rain ? '#93a9c4' : '#a9dbe8', gx, gy, gw, gh);
    px(c, dark ? '#38426f' : rain ? '#7f94ae' : '#c8ebee', gx, gy + 22, gw, 12);
    for (const [x, w, h, color] of [[0, 34, 32, '#c98a86'], [38, 26, 24, '#d8b98a'], [104, 40, 30, '#8f8ac0'], [150, 32, 26, '#c98a86']] as const) {
      px(c, dark ? '#2f3560' : color, gx + x, gy + 40 - h, w, h);
      for (let k = 5; k < w - 6; k += 9) for (let v = 5; v < h - 5; v += 9) px(c, dark || rain ? '#f7d98a' : '#fff4d8', gx + x + k, gy + 40 - h + v, 4, 5);
    }
    px(c, dark ? '#5d6184' : rain ? '#a9a4ae' : '#e9d3b2', gx, gy + 40, gw, 12); px(c, dark ? '#484c70' : '#c9b196', gx, gy + 40, gw, 1);
    if (tale.where('Grace') === 'street') {
      const lean = Math.sin(t * 1.5) > 0.9 ? 1 : 0;
      drawPerson(c, 'Grace', gx + 118 + lean, gy + 54, 'right', { blink: t % 3.3 < 0.14 }); drawPerson(c, 'Wren', gx + 146 - lean, gy + 54, 'left', { blink: (t + 1) % 3.9 < 0.14 });
      px(c, LINE, gx + 131, gy + 8, 2, 26); for (let y = 0; y < 9; y++) px(c, y === 8 ? LINE : '#e8606a', gx + 132 - 12 - y * 1.6, gy + 1 + y, 24 + y * 3.2, 1); px(c, '#f58c97', gx + 124, gy + 3, 7, 1);
    }
    if (rain) { c.fillStyle = 'rgb(230 242 255 / .75)'; for (let i = 0; i < 46; i++) c.fillRect(gx + ((i * 47 + Math.floor(t * 20)) % gw), Math.round(gy + ((i * 31 + t * 95) % (gh + 8)) - 8), 1, 5); }
    c.restore();
  });
  for (const [x, y, w, h] of [[gx - 5, gy - 5, gw + 10, 5], [gx - 5, gy + gh, gw + 10, 6], [gx - 5, gy, 5, gh], [gx + gw, gy, 5, gh]]) { px(ctx, LINE, x - 1, y - 1, w + 2, h + 2); }
  world.under.push((c) => {
    for (const [x, y, w, h] of [[gx - 4, gy - 4, gw + 8, 4], [gx - 4, gy + gh, gw + 8, 5], [gx - 4, gy, 4, gh], [gx + gw, gy, 4, gh], [gx + 62, gy, 3, gh], [gx + 126, gy, 3, tale.where('Grace') === 'street' ? 0 : gh]]) if (h) px(c, '#f6dea9', x, y, w, h);
    px(c, '#d6b898', gx - 4, gy + gh + 3, gw + 8, 2);
    for (let x = 0; x < gw + 8; x += 12) { px(c, LINE, gx - 4 + x, gy - 5, 12, 11); px(c, (x / 12) % 2 ? '#fffaf0' : '#c9566f', gx - 3 + x, gy - 5, 11, 9); }
  });

  const bar = counter();
  world.things.push({ y: 138, draw(c, t) { shadow(c, 20, 138, 216); c.drawImage(bar, 20, 78); steam(c, 42, 82, t); steam(c, 64, 82, t + 0.4); } });
  fill(1, 1, WALL, 14, 4);
  world.spots.push({ x: 52, y: 156, hit: [30, 76, 52, 62], label: 'Admire the machine', marker: [56, 70], reach: 24, use(p) { play('cook'); p.burst('bubble', 56, 90, 8); } });

  const TABLE = sprite(74, 24, (c) => { c.drawImage(table(74, '#fff1ec'), 0, 0); px(c, LINE, 25, 1, 24, 15); drawKrama(c, 26, 1, 22, 14); });
  const couch = sprite(92, 40, (c) => { box(c, 0, 4, 92, 36, '#c9566f'); px(c, '#e07f92', 2, 5, 88, 4); px(c, '#b0465e', 45, 9, 1, 16); for (const x of [14, 30, 60, 76]) px(c, '#a33f56', x, 15, 2, 2); box(c, 0, 24, 92, 16, '#d96a80'); px(c, '#eb8a9b', 2, 25, 88, 2); });
  world.things.push({ y: 142, draw(c) { shadow(c, 264, 142, 92); c.drawImage(couch, 264, 104); } }, {
    y: 162,
    draw(c, t) {
      shadow(c, 274, 162, 74); c.drawImage(TABLE, 274, 138);
      const together = tale.where('Wren') === 'closer';
      if (tale.where('Grace') !== 'out' && tale.where('Grace') !== 'street') {
        mug(c, 284, 146, '#9db8ec'); steam(c, 283, 138, t);
        px(c, LINE, 291, 139, 6, 7); px(c, '#f2b43c', 292, 141, 4, 4); if (!tale.honey) px(c, '#fffaf0', 291, 138, 6, 2); else { px(c, '#fffaf0', 298, 145, 6, 1); px(c, '#c48f63', 294, 134, 1, 7); }
        if (!together) { px(c, LINE, 299, 142, 11, 6); px(c, '#fffaf4', 300, 143, 9, 4); px(c, '#f392a4', 302, 144, 3, 1); }
      }
      if (['seat', 'closer', 'order'].includes(tale.where('Wren'))) { mug(c, 336, 146, '#fffaf4', '#f3a6b8'); steam(c, 335, 138, t + 0.5); }
      if (tale.cup) { px(c, LINE, 317, 136, 9, 11); px(c, '#fffaf4', 318, 137, 7, 9); heart(c, '#e8566d', 321 + (Math.floor(t * 3) % 2 ? 0 : 1), 141); }
      if (tale.where('Theo') === 'seat') { px(c, LINE, 308, 137, 4, 9); px(c, '#fffaf4', 309, 138, 2, 7); blob(c, 309, 134 + Math.round(Math.sin(t * 9) * 0.6), 1, 2, '#f7b04a'); for (const x of [290, 333]) c.drawImage(icon('cheesecake'), 0, 0, 17, 17, x - 6, 134, 13, 13); }
    },
  });
  fill(1, 16, WALL, 7, 5);

  const desk = (x: number, foot: number, lid: string, cup: string, here: () => boolean) => {
    const [image, screen] = [table(48), LAPTOP(lid)];
    world.things.push({ y: foot, draw(c, t) { shadow(c, x - 24, foot, 48); c.drawImage(image, x - 24, foot - 24); if (here()) { c.drawImage(screen, x - 14, foot - 34); mug(c, x + 16, foot - 16, cup); steam(c, x + 15, foot - 24, t); } } });
  };
  const chair = (x: number, foot: number) => world.things.push({ y: foot - 4, draw(c) { px(c, LINE, x - 11, foot - 25, 22, 24); px(c, '#c48f63', x - 10, foot - 24, 20, 22); px(c, '#dba878', x - 10, foot - 24, 20, 3); } });
  chair(112, 200); desk(112, 216, '#8fc99b', '#f7d154', () => tale.where('Theo') === 'laptop');
  const ROUND = table(48);
  chair(422, 158);
  world.things.push({ y: 174, draw(c, t) { shadow(c, 398, 174, 48); c.drawImage(ROUND, 398, 150); if (tale.where('Wren') === 'corner') { mug(c, 432, 158, '#fffaf4', '#f3a6b8'); steam(c, 431, 150, t); } } }, {
    y: 181, draw(c) { if (tale.where('Wren') !== 'corner') return; shadow(c, 441, 181, 18); px(c, LINE, 446, 160, 8, 6); px(c, '#6b7a5a', 448, 162, 4, 5); box(c, 441, 165, 18, 16, '#8a9a70'); px(c, '#a9b88c', 442, 166, 16, 2); px(c, '#6b7a5a', 444, 172, 12, 6); px(c, '#efd069', 449, 174, 2, 2); },
  });
  fill(1, 5, 11, 4, 3); fill(1, 25, 9, 4, 2);

  const bunny = [384, 238];
  chair(bunny[0], bunny[1]); desk(bunny[0], 254, '#f392a4', '#b6dd90', () => true);
  world.things.push({ y: bunny[1], draw: (c, t) => { drawCritter(c, 'bunny', bunny[0], bunny[1] - 4, 'down', Math.sin(t * 9) > 0.2 ? -1 : 0, 0, t % 4.1 < 0.13); px(c, LINE, bunny[0] - 10, bunny[1] - 31, 21, 2); for (const x of [-12, 9]) { px(c, LINE, bunny[0] + x, bunny[1] - 31, 5, 9); px(c, '#7f8be0', bunny[0] + x + 1, bunny[1] - 30, 3, 7); } } });
  fill(1, 22, 13, 4, 3);
  world.spots.push({ x: bunny[0], y: 268, hit: [360, 196, 48, 60], label: 'Talk to the bunny', marker: [bunny[0], 196], talk: () => ({ who: 'Bunny', lines: [['I am on a deadline.', 'It was yesterday.'], ['These headphones are not playing anything. They are for the look.'], ['I came in for one coffee. In spring.']][life.s.day % 3] }) });

  const seat = (label: string, x: number, y: number, z: number, from: [number, number]) => world.spots.push({ x: from[0], y: from[1], hit: [x - 14, y - 26, 28, 32], label, marker: [x, y - 40], reach: 20, use(p) { p.rest({ x, y, z, dir: 'down', cut: 36, off: from }); play('soft'); } });
  const small = table(34);
  world.things.push(stand(300, 246, small), stool(272, 248), stool(328, 248), { y: 247, draw(c, t) { c.drawImage(LOTUS, 292, 215); px(c, LINE, 297, 224, 7, 7); px(c, '#9db8ec', 298, 225, 5, 5); steam(c, 288, 218, t); } });
  fill(1, 18, 14, 1, 1);
  seat('Sit down', 272, 242, 249, [272, 264]); seat('Sit down', 328, 242, 249, [328, 264]);

  px(ctx, LINE, 38, 306, 164, 84); px(ctx, '#8fc99b', 39, 307, 162, 82); px(ctx, '#fffaf0', 43, 311, 154, 74); px(ctx, '#b6dfbd', 45, 313, 150, 70);
  world.things.push({ y: 344, draw(c) { shadow(c, 74, 344, 92); c.drawImage(couch, 74, 306); } }, { y: 364, draw(c, t) { shadow(c, 83, 364, 74); c.drawImage(TABLE, 83, 340); c.drawImage(LOTUS, 112, 330); mug(c, 148, 349, '#f7d154'); steam(c, 147, 341, t); } });
  fill(1, 5, 20, 5, 3);
  seat('Sit on the sofa', 98, 348, 350, [98, 382]); seat('Sit on the sofa', 142, 348, 350, [142, 382]);
  for (const x of [52, 188]) { world.things.push(plant(x, 344, '#7f9bd8')); fill(1, Math.floor((x - 6) / T), 21, 1, 1); }

  for (const [x, y] of [[27, 200], [27, 438], [674, 438]] as const) { world.things.push(stand(x, y, LOTUS_JAR, 22)); fill(1, Math.floor((x - 6) / T), Math.floor((y - 6) / T), 1, 1); }

  craftCorner(world, ctx, life, ROOM * T - T, fill);

  for (const x of [128, 311, 421]) world.glow.push({ x, y: 116, r: 60, on: () => true });
  for (const [x, y] of [[112, 196], [384, 236], [300, 238], [120, 340]]) world.glow.push({ x, y, r: 40, on: () => true });

  for (const [who, walker] of people) {
    const mood = (): Mood | undefined => (who === 'Theo' && tale.crying ? 'sad' : tale.honey && who !== 'Theo' && who !== 'Mina' ? 'glad' : undefined);
    world.things.push({
      get y() { return walker.y; },
      draw(c, t) {
        if (!walker.here) return;
        const seated = !walker.moving && STANDS[walker.place].cut;
        const k = PEOPLE.indexOf(who) * 1.3;
        const bob = !walker.moving && Math.sin(t * 2 + k) > 0.8 ? 1 : 0;
        const sob = walker.place === 'pane' && !walker.moving && Math.sin(t * 7) > 0.3 ? 1 : 0;
        const look = who === 'Theo' && walker.place === 'laptop' && t % 6 < 1.6 ? 'right' : walker.dir;
        drawPerson(c, who, Math.round(walker.x), Math.round(walker.y) + bob + sob, look, { step: walker.moving ? Math.floor(walker.walked / 9) % 4 : 0, blink: (t + k) % 3.6 < 0.14, mood: mood(), cut: seated || 42 });
        if (who === 'Theo' && tale.crying && !walker.moving) for (let i = 0; i < 4; i++) { const f = (t * 0.8 + i / 4) % 1; px(c, '#8fd0f0', walker.x + (i % 2 ? 9 : -10) + (i % 2 ? f * 5 : -f * 5), walker.y - 22 + f * f * 22, 2, 3); }
      },
    });
    const ask = () => STANDS[walker.place].ask ?? [0, 0];
    const spot: Spot = {
      get x() { return ask()[0]; }, get y() { return ask()[1]; },
      get hit(): [number, number, number, number] { return [walker.x - 13, walker.y - 40, 26, who === 'Mina' ? 30 : 40]; },
      get marker(): [number, number] { return [walker.x, walker.y - 42]; },
      get reach() { return tale.wants(who) ? 30 : 20; },
      label: () => { const { missing, beat } = tale; return tale.wants(who) && beat?.bring && !missing ? `Give ${who} the ${beat.bring === 'muffin' ? 'muffin' : 'rose matcha'}` : `Talk to ${who}`; },
      off: () => gone(walker.place) || walker.moving,
      talk: () => tale.talk(who, (item) => life.gave(item, [walker.x, walker.y - 30]), () => life.secret('honey')),
    };
    world.spots.push(spot);
  }
  world.spots.push({ x: 176, y: 156, hit: [98, 76, 138, 64], label: 'Order something', marker: [196, 74], reach: 40, use: (p) => p.panel('cafe') });
  world.spots.push({
    x: 400, y: 102, hit: [gx + 96, gy, 80, gh], label: 'Listen in', marker: [gx + 132, gy + 6], reach: 34, off: () => !tale.wants('window'),
    talk: () => tale.talk('window', () => {}, () => {}),
  });

  world.over.push((c, t) => {
    const lift = CALM.matches ? 0 : Math.abs(Math.sin(t * 3)) * 3;
    const flag = (x: number, y: number) => {
      const [bx, by] = [Math.round(x), Math.round(y - lift)];
      const item = tale.missing;
      const r = item ? 11 : 6;
      px(c, LINE, bx - r, by - r * 2, r * 2 + 1, r * 2 + 1); px(c, LINE, bx - r - 1, by - r * 2 + 1, r * 2 + 3, r * 2 - 1); px(c, item ? '#fffaf0' : '#f7d154', bx - r, by - r * 2 + 1, r * 2 + 1, r * 2 - 1); px(c, LINE, bx - 1, by + 1, 3, 2);
      if (item) c.drawImage(icon(item), bx - 8, by - 19); else { px(c, '#7a1f45', bx - 1, by - 10, 3, 5); px(c, '#7a1f45', bx - 1, by - 3, 3, 2); }
    };
    for (const [who, walker] of people) if (tale.wants(who) && walker.here) flag(walker.x, walker.y - 45);
    if (tale.wants('window')) flag(gx + 132, gy + 20);
    if (tale.where('Wren') === 'closer') for (let i = 0; i < 3; i++) { const k = (t * 0.35 + i / 3) % 1; if (k < 0.85) heart(c, i % 2 ? '#ff7fa3' : '#f9b7c1', 310 + Math.round(Math.sin(t + i * 2) * 8), 104 - Math.round(k * 26)); }
  });

  frontDoor(world, ctx, '#c9566f', '#e07f92');
  fill(0, MID / T - 1, ROWS - 1, 2, 1);
  return world;
}
