import { pixelText, px, sheet, type Ctx, type Dir } from './art';
import { LINE, blob } from './critters';
import { CALM, T, WALL, box, heart, plant, shadow, sprite, stool, type World } from './kit';
import type { Life } from './life';
import { FRIEND_SKIN, drawPerson, type Friend } from './people';
import { play } from './sound';

const FEET = 178;
const TOP = 172;
const FOOT = 214;
const TAPE = ['#f392a4', '#f7d154', '#8fc99b', '#9db8ec', '#c9a6e4'];

const star = (c: Ctx, color: string, x: number, y: number) => { px(c, color, x - 2, y - 1, 5, 2); px(c, color, x - 1, y - 2, 3, 4); px(c, color, x, y - 3, 1, 6); };
const flower = (c: Ctx, color: string, x: number, y: number) => { px(c, color, x - 2, y - 1, 5, 3); px(c, color, x - 1, y - 2, 3, 5); px(c, '#f7d154', x, y, 1, 1); };
const photo = (c: Ctx, x: number, y: number, sky: string, land: string) => { px(c, LINE, x, y, 13, 14); px(c, '#fffaf4', x + 1, y + 1, 11, 12); px(c, sky, x + 2, y + 2, 9, 7); px(c, land, x + 2, y + 6, 9, 3); };
const roll = (c: Ctx, x: number, y: number, color: string) => { blob(c, x, y, 4, 3, LINE); blob(c, x, y, 3, 2, color); px(c, LINE, x - 1, y, 3, 1); };

const book = () => sprite(40, 18, (c) => {
  px(c, LINE, 0, 1, 40, 17); px(c, '#c9a6e4', 1, 2, 38, 15); px(c, '#fffaf0', 2, 1, 17, 14); px(c, '#fff4d8', 21, 1, 17, 14); px(c, '#d6b898', 19, 1, 2, 14);
  px(c, '#f9b7c1', 4, 3, 7, 6); px(c, '#fffaf4', 5, 4, 5, 3); px(c, '#9db8ec', 12, 4, 5, 1); px(c, '#d6b898', 12, 6, 5, 1); px(c, '#8fc99b', 4, 11, 13, 2);
});

const longTable = () => sprite(180, FOOT - TOP, (c) => {
  for (const x of [10, 162]) { px(c, LINE, x, 26, 8, 16); px(c, '#a9744f', x + 1, 26, 6, 15); }
  px(c, LINE, 1, 0, 178, 32); px(c, LINE, 0, 1, 180, 30); px(c, '#ffe3e6', 1, 1, 178, 24); px(c, '#fff4f2', 2, 1, 176, 1);
  for (let x = 1; x < 179; x += 10) { px(c, '#f9c8d1', x, 25, 5, 5); px(c, '#fffaf4', x + 5, 25, Math.min(5, 174 - x), 5); }
});

const shelf = () => sprite(70, 46, (c) => {
  box(c, 0, 0, 70, 46, '#c48f63'); px(c, '#8d5f45', 3, 3, 64, 18); px(c, '#8d5f45', 3, 25, 64, 18);
  TAPE.forEach((color, i) => { px(c, LINE, 6 + i * 6, 9, 5, 12); px(c, color, 7 + i * 6, 10, 3, 10); px(c, '#fff4d8', 7 + i * 6, 12, 3, 1); });
  box(c, 40, 8, 11, 13, '#9db8ec'); for (const [x, color] of [[42, '#f7d154'], [45, '#e8606a'], [48, '#8fc99b']] as const) px(c, color, x, 4, 2, 5);
  box(c, 54, 12, 11, 9, '#f392a4'); heart(c, '#fffaf0', 59, 15);
  TAPE.forEach((color, i) => roll(c, 9 + i * 9, 39, color)); roll(c, 13, 33, '#e8606a'); roll(c, 23, 33, '#fffaf0');
  box(c, 52, 29, 13, 14, '#fff4d8'); star(c, '#efb03e', 58, 36);
});

const pinboard = () => sprite(104, 46, (c) => {
  box(c, 0, 0, 104, 46, '#c48f63'); px(c, '#e7c79a', 3, 3, 98, 40);
  for (let i = 0; i < 40; i++) px(c, '#d8b27f', 4 + ((i * 37) % 96), 4 + ((i * 23) % 38), 1, 1);
  photo(c, 8, 8, '#a9dbe8', '#8fc99b'); photo(c, 25, 11, '#f9c8d1', '#c9a6e4'); photo(c, 86, 8, '#ffe3a8', '#f28497');
  for (const [x, y, color] of [[14, 7, '#e8606a'], [31, 10, '#7f8be0'], [92, 7, '#4f9a76']] as const) px(c, color, x - 1, y, 3, 2);
  px(c, LINE, 41, 7, 42, 15); px(c, '#fffaf4', 42, 8, 40, 13); pixelText(c, 'CRAFTS', 62, 11, '#c9566f');
  heart(c, '#e8566d', 50, 32); star(c, '#efb03e', 62, 33); flower(c, '#7f9bd8', 73, 32); heart(c, '#f392a4', 89, 32); flower(c, '#f28497', 14, 33); star(c, '#4f9a76', 34, 35);
});

interface Seat { who: Friend; x: number; lines: [string[], string[], string[]]; work: (c: Ctx, t: number, x: number) => void }

const hand = (c: Ctx, who: Friend, x: number, y: number) => { blob(c, x, y, 3, 2, LINE); blob(c, x, y, 2, 1, FRIEND_SKIN[who]); };

const SEATS: Seat[] = [
  {
    who: 'Posy', x: 522,
    lines: [
      ['I have cut out forty one hearts.', 'We needed six.'],
      ['Every page gets washi tape.', 'Even the pages about washi tape.'],
      ['If you see a tiny paper star, it is mine.', 'They get everywhere.'],
    ],
    work(c, t, x) {
      const snip = Math.sin(t * 7) > 0;
      const slide = Math.round((Math.sin(t * 0.9) + 1) * 3);
      px(c, LINE, x - 17, TOP + 7, 21, 13); px(c, '#f9b7c1', x - 16, TOP + 8, 19, 11); heart(c, '#e8566d', x - 7, TOP + 12);
      hand(c, 'Posy', x - 14, TOP + 9);
      const [sx, sy] = [x + 7 - slide, TOP + 11];
      px(c, '#7b87a6', sx - 6, sy - (snip ? 2 : 0), 7, 1); px(c, '#b9c4d8', sx - 6, sy + (snip ? 2 : 1), 7, 1); px(c, '#e8606a', sx + 1, sy - 2, 4, 2); px(c, '#e8606a', sx + 1, sy + 2, 4, 2);
      hand(c, 'Posy', sx + 5, sy + 1);
      for (const [dx, dy, color] of [[-20, 21, '#f392a4'], [11, 19, '#f7d154'], [-2, 22, '#9db8ec'], [14, 8, '#e8566d']] as const) px(c, color, x + dx, TOP + dy, 2, 2);
    },
  },
  {
    who: 'Juno', x: 576,
    lines: [
      ['This page is our picnic.', 'This page is also a little bit of the picnic. Jam.'],
      ['We come here every week and never finish a page.', 'That is sort of the point.'],
      ['Print your photos!', 'Then put too many stickers on them.'],
    ],
    work(c, t, x) {
      c.drawImage(BOOK(), x - 20, TOP + 4);
      const beat = (t * 0.45) % 4;
      const k = beat % 1;
      const n = Math.floor(beat);
      const spots = [[7, 8], [14, 8], [7, 14], [14, 14]] as const;
      const stick = (i: number, x0: number, y0: number) => [heart, star, flower, heart][i](c, ['#e8566d', '#efb03e', '#7f9bd8', '#f392a4'][i], x0, y0);
      for (let i = 0; i < n; i++) stick(i, x + spots[i][0], TOP + spots[i][1]);
      const press = Math.min(1, k / 0.6);
      const [tx, ty] = [x + spots[n][0], TOP + spots[n][1]];
      const [hx, hy] = [x + 24 + (tx - x - 24) * press, TOP + 14 + (ty - TOP - 14) * press - Math.sin(press * Math.PI) * 5];
      stick(n, Math.round(hx), Math.round(hy));
      hand(c, 'Juno', x - 17, TOP + 12); hand(c, 'Juno', Math.round(hx + 4), Math.round(hy + (k > 0.6 && k < 0.75 ? 2 : 3)));
    },
  },
  {
    who: 'Suki', x: 630,
    lines: [
      ['I am painting a cloud.', 'It was going to be a cat.'],
      ['The blue water is for brushes.', 'The other cup is tea. I have mixed them up twice.'],
      ['Nobody here is good at drawing hands.', 'So everyone gets mittens.'],
    ],
    work(c, t, x) {
      px(c, LINE, x - 14, TOP + 4, 25, 17); px(c, '#fffaf4', x - 13, TOP + 5, 23, 15); px(c, '#cfe8f3', x - 11, TOP + 7, 19, 11);
      for (const [dx, dy, r] of [[-6, 13, 3], [-1, 11, 4], [4, 13, 3]] as const) blob(c, x + dx, TOP + dy, r, 2, '#ffffff');
      blob(c, x + 19, TOP + 13, 6, 4, LINE); blob(c, x + 19, TOP + 13, 5, 3, '#dba878'); TAPE.slice(0, 4).forEach((color, i) => px(c, color, x + 15 + (i % 2) * 5, TOP + 11 + (i > 1 ? 3 : 0), 3, 2));
      hand(c, 'Suki', x - 12, TOP + 14);
      const dip = t % 5 > 4;
      const [bx, by] = dip ? [x + 17, TOP + 11] : [x - 2 + Math.round(Math.sin(t * 3) * 6), TOP + 12 + Math.round(Math.sin(t * 6) * 1.4)];
      for (let i = 0; i < 9; i++) px(c, i < 2 ? '#7f9bd8' : i < 4 ? '#b9c4d8' : '#c9566f', bx + Math.round(i * 0.7), by - i, 2, 1);
      hand(c, 'Suki', bx + 5, by - 4);
    },
  },
];
let open: HTMLCanvasElement | undefined;
const BOOK = () => (open ??= book());

export function craftCorner(world: World, ctx: Ctx, life: Life, x0: number, fill: (value: number, cx: number, cy: number, w: number, h: number) => void) {
  const mid = SEATS[1].x;
  ctx.drawImage(shelf(), x0 + 18, 5); ctx.drawImage(pinboard(), mid - 18, 5);
  px(ctx, LINE, mid - 102, 136, 204, 98); px(ctx, '#f3a6b8', mid - 101, 137, 202, 96); px(ctx, '#fffaf0', mid - 97, 141, 194, 88); px(ctx, '#f9c8d1', mid - 95, 143, 190, 84);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 10; x++) heart(ctx, '#f7b3c0', mid - 88 + x * 19 + (y % 2) * 8 - 4, 152 + y * 21);
  for (let y = 138; y < 232; y += 4) for (const x of [mid - 105, mid + 102]) px(ctx, '#f3a6b8', x, y, 3, 2);

  const lights = [...Array(12)].map((_, i) => [x0 + 14 + i * 17, 60 + Math.round(Math.sin((i / 11) * Math.PI * 3) ** 2 * 5)] as const);
  world.under.push((c, t) => lights.forEach(([x, y], i) => {
    if (i) px(c, '#7a5c55', x - 13, y - 2, 11, 1);
    px(c, LINE, x - 2, y - 3, 5, 6); px(c, CALM.matches || Math.sin(t * 2.4 + i * 1.9) > -0.3 ? '#ffe48c' : '#e8a95c', x - 1, y - 2, 3, 4);
  }));

  const board = longTable();
  const chairs = sprite(24, 26, (c) => { box(c, 0, 0, 24, 26, '#8fc99b'); px(c, '#b6dfbd', 1, 1, 22, 3); heart(c, '#fffaf0', 12, 9); });
  SEATS.forEach(({ who, x, lines }, i) => {
    world.things.push({
      y: FEET,
      draw(c, t) {
        const k = t + i * 1.7;
        const chat = k % 9;
        const dir: Dir = i === 1 ? (chat < 1.4 ? 'left' : chat > 4 && chat < 5.4 ? 'right' : 'down') : chat < 1.4 ? (i ? 'left' : 'right') : 'down';
        c.drawImage(chairs, x - 12, FEET - 27);
        drawPerson(c, who, x, FEET + (Math.sin(k * 2.2) > 0.75 ? 1 : 0), dir, { blink: k % 3.7 < 0.14, mood: chat > 6.5 && chat < 7.6 ? 'glad' : undefined, cut: 36 });
      },
    });
    world.spots.push({ x, y: 228, hit: [x - 24, 134, 48, 76], label: `Talk to ${who}`, marker: [x, 132], reach: 24, talk: () => ({ who, lines: lines[life.s.day % 3] }) });
  });
  world.glow.push({ x: mid, y: 168, r: 92, on: () => true });
  world.things.push({
    y: FOOT,
    draw(c, t) {
      shadow(c, mid - 90, FOOT, 180); c.drawImage(board, mid - 90, TOP);
      SEATS.forEach(({ x, work }, i) => work(c, CALM.matches ? 0 : t + i * 0.8, x));
      roll(c, 548, TOP + 9, '#8fc99b'); roll(c, 546, TOP + 16, '#c9a6e4');
      px(c, LINE, 603, TOP - 1, 8, 9); px(c, '#e3f1f2', 604, TOP, 6, 7); px(c, '#8fc4e8', 604, TOP + 2, 6, 5); px(c, '#c9566f', 606, TOP - 6, 1, 7); px(c, '#f7d154', 608, TOP - 5, 1, 6);
      px(c, LINE, 603, TOP + 13, 8, 7); px(c, '#fffaf4', 604, TOP + 14, 6, 5); px(c, '#c98a5a', 604, TOP + 14, 6, 1);
    },
  });
  fill(1, Math.floor((mid - 90) / T), Math.floor((FEET - 14) / T), 12, 3);

  for (const x of [549, 603]) {
    world.things.push(stool(x, 240));
    world.spots.push({ x, y: 254, hit: [x - 13, 216, 26, 28], label: 'Sit down', marker: [x, 206], reach: 18, use(p) { p.rest({ x, y: 234, z: 241, dir: 'up', cut: 36, off: [x, 254] }); play('soft'); } });
  }
  for (const [x, y] of [[x0 + 210, 118], [x0 + 210, 290]] as const) { world.things.push(plant(x, y, '#7f9bd8')); fill(1, Math.floor((x - 6) / T), Math.floor((y - 6) / T), 1, 1); }
}
