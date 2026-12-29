import { px, type Ctx } from './art';
import { LINE, blob } from './critters';
import { bench, box, drawRug, heart, npc, plant, shadow, sprite, stand, stool, teaTable, type Player, type World } from './kit';

export const HOME_PLACES = 10;
const ACROSS = 3;
const PER_ROOM = 4;

type Kit = 'tea' | 'plants' | 'bench' | 'pillows' | 'frogs' | 'candles' | 'toys' | 'desk';
interface Look { wall: string; kit: Kit; rug: string; floor?: [string, string, string] }
export interface Room { name: string; look: Look; pieces: number }

const TILES: [string, string, string][] = [['#f3dfc0', '#e8c9a8', '#d9b691'], ['#f7dfe2', '#eec6cd', '#dcaab5'], ['#dfe6f3', '#c8d3e8', '#b0bdd8']];
const LOOKS: Look[] = [
  { wall: 'pink', kit: 'tea', rug: 'green' }, { wall: 'green', kit: 'plants', rug: 'butter' }, { wall: 'butter', kit: 'bench', rug: 'indigo', floor: TILES[0] },
  { wall: 'indigo', kit: 'pillows', rug: 'pink' }, { wall: 'tile', kit: 'frogs', rug: 'butter', floor: TILES[2] }, { wall: 'timber', kit: 'candles', rug: 'pink' },
  { wall: 'pink', kit: 'toys', rug: 'indigo', floor: TILES[1] }, { wall: 'stone', kit: 'desk', rug: 'green' },
];
const NAMES = [
  'Tea room', 'Plant room', 'Sunny room', 'Pillow room', 'Frog room', 'Candle room', 'Toy room', 'Letter room',
  'Cake room', 'Fern room', 'Quiet room', 'Nap room', 'Puddle room', 'Honey room', 'Puzzle room', 'Postcard room',
  'Biscuit room', 'Moss room', 'Window room', 'Cloud room', 'Duck room', 'Amber room', 'Button room', 'Ink room',
];

export function planRooms(pieces: number): Room[][] {
  const floors: Room[][] = [];
  for (let left = pieces, made = 0; left > 0;) {
    const holds = ACROSS * PER_ROOM;
    const here = Math.min(left, left > holds ? holds - 1 : holds);
    const more = left > here;
    const rooms = Math.ceil((here + (more ? 1 : 0)) / PER_ROOM);
    let rest = here;
    floors.push(Array.from({ length: rooms }, (_, k) => {
      const n = Math.min(more && k === 0 ? PER_ROOM - 1 : PER_ROOM, Math.ceil(rest / (rooms - k)));
      rest -= n;
      const room = { name: NAMES[made] ?? `Room ${made + 1}`, look: LOOKS[made % LOOKS.length], pieces: n };
      made++;
      return room;
    }));
    left -= here;
  }
  return floors;
}

const PILLOW = (color: string, light: string) => sprite(30, 16, (c) => { blob(c, 15, 9, 14, 6, LINE); blob(c, 15, 9, 13, 5, color); blob(c, 14, 7, 9, 2, light); px(c, LINE, 15, 8, 1, 2); });
const CANDLE = sprite(12, 30, (c) => { px(c, LINE, 1, 24, 10, 6); px(c, '#efc04a', 2, 25, 8, 4); px(c, LINE, 3, 9, 6, 16); px(c, '#fffaf4', 4, 10, 4, 15); px(c, '#dcd2de', 7, 10, 1, 15); });
const BLOCKS = sprite(34, 30, (c) => { box(c, 0, 16, 16, 14, '#e58ca2'); box(c, 17, 16, 16, 14, '#8d9cd6'); box(c, 9, 2, 16, 15, '#efd069'); heart(c, '#fffaf0', 8, 22); px(c, '#fffaf0', 22, 20, 6, 6); px(c, '#9e4d68', 14, 6, 5, 6); });
const DESK = sprite(50, 34, (c) => { for (const x of [2, 43]) { px(c, LINE, x, 24, 5, 10); px(c, '#c48f63', x + 1, 24, 3, 9); } box(c, 0, 10, 50, 16, '#dba878'); px(c, '#eac290', 1, 11, 48, 4); box(c, 8, 5, 16, 9, '#fffaf4'); px(c, '#8d9cd6', 11, 8, 9, 1); px(c, '#8d9cd6', 11, 10, 6, 1); px(c, LINE, 36, 4, 6, 8); px(c, '#36407f', 37, 7, 4, 4); px(c, '#fffaf0', 39, 0, 1, 7); });

export function furnisher(
  world: World, ctx: Ctx,
  sit: (label: string, x: number, y: number, from: [number, number], z: number, extra?: (p: Player) => void) => void,
  block: (x: number, y: number, w: number, h?: number) => void,
) {
  const KITS: Record<Kit, (x: number, y: number) => void> = {
    tea(x, y) { world.things.push(teaTable(x + 112, y + 74), stool(x + 80, y + 74), stool(x + 144, y + 74)); block(x + 100, y + 64, 26, 10); sit('Sit for tea', x + 144, y + 66, [x + 164, y + 76], y + 75); },
    plants(x, y) { for (const [dx, dy, pot] of [[40, 78, '#f392a4'], [66, 88, '#efc269'], [150, 88, '#8d9cd6'], [178, 78, '#f392a4']] as const) { world.things.push(plant(x + dx, y + dy, pot)); block(x + dx - 7, y + dy - 10, 14, 10); } },
    bench(x, y) { world.things.push(bench(x + 88, y + 74)); block(x + 90, y + 64, 44, 10); sit('Sit on the bench', x + 112, y + 71, [x + 112, y + 88], y + 75); },
    pillows(x, y) { for (const [dx, dy, color, light] of [[70, 72, '#e58ca2', '#f6a7b4'], [112, 82, '#efd069', '#f8eab5'], [154, 72, '#9aca99', '#b9e0b0']] as const) { world.things.push(stand(x + dx, y + dy, PILLOW(color, light))); sit('Flop on a pillow', x + dx, y + dy - 4, [x + dx, y + dy + 8], y + dy + 1); } },
    frogs(x, y) { world.things.push(npc('frog', x + 74, y + 76, 'right'), npc('frog', x + 112, y + 86, 'down'), npc('frog', x + 150, y + 76, 'left')); for (const dx of [68, 106, 144]) block(x + dx, y + 68, 12, 10); },
    candles(x, y) {
      for (const [dx, dy] of [[60, 80], [112, 88], [164, 80]]) {
        const [cx, cy] = [x + dx, y + dy];
        world.things.push({ y: cy, draw(c, t) { shadow(c, cx - 6, cy, 12); c.drawImage(CANDLE, cx - 6, cy - 30); blob(c, cx, cy - 24 + Math.round(Math.sin(t * 8 + dx) * 0.6), 1, 2, '#f7b04a'); px(c, '#fff1ab', cx, cy - 24, 1, 2); } });
        world.glow.push({ x: cx, y: cy - 22, r: 34, on: () => true });
        block(cx - 6, cy - 8, 12, 6);
      }
    },
    toys(x, y) { world.things.push(stand(x + 80, y + 80, BLOCKS), npc('bunny', x + 144, y + 82, 'left')); block(x + 66, y + 68, 28, 10); block(x + 138, y + 70, 12, 10); },
    desk(x, y) { world.things.push(stand(x + 112, y + 78, DESK), stool(x + 156, y + 80)); block(x + 90, y + 66, 44, 10); sit('Sit and write', x + 156, y + 72, [x + 174, y + 82], y + 81); },
  };
  return ({ kit, rug }: Look, x: number, y: number) => {
    drawRug(ctx, x + 112, y + 34, 58, rug);
    KITS[kit](x, y);
  };
}
