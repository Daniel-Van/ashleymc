import { CROPS, RIPE, age, harvest, tend, type CropId, type Plot } from './garden';
import { ITEMS, JAR, JAR_RATE, UPGRADES, type Life } from './life';

export const ROLES = [
  { id: 'dig', name: 'Digger frog', does: 'Digs', idle: 'Digs up bare grass', price: 500, from: 1, speed: 1 },
  { id: 'water', name: 'Water frog', does: 'Waters', idle: 'Waters dry seeds', price: 900, from: 3, speed: 3 },
  { id: 'plant', name: 'Planter frog', does: 'Plants', idle: 'Buys and plants seeds', price: 2000, from: 5, speed: 1 },
  { id: 'pick', name: 'Picker frog', does: 'Picks', idle: 'Fills the crate', price: 5000, from: 8, speed: 1 },
  { id: 'sell', name: 'Seller frog', does: 'Sells', idle: 'Sells from the crate', price: 9000, from: 11, speed: 2 },
] as const;
export type Role = (typeof ROLES)[number]['id'];
export const TOP_FROG = 20;
export const rate = (role: Role, level: number) => (level ? 0.12 * 1.17 ** (level - 1) * ROLES.find((r) => r.id === role)!.speed : 0);
export const frogsFor = (level: number) => (level ? Math.min(4, 1 + Math.floor(level / 4)) : 0);

export interface Lot { cx: number; cy: number; w: number; h: number }
export const LOTS: Lot[] = [[12, 25], [24, 25], [3, 25], [33, 25], [12, 11], [24, 11], [3, 11], [33, 11], [12, 4], [24, 4], [3, 4], [33, 4]].map(([cx, cy]) => ({ cx, cy, w: 8, h: 5 }));
const FIRST_LAND = 2000;
const LAND_RATE = 6;
const FROG_RATE = 2.6;
export const TOP_CROP = 10;
const TASTE = 1.2;
const CROP_RATE = 1.9;
const UNLOCK: Record<CropId, number> = { carrot: 200, tulip: 300, strawberry: 500, tomato: 3000, pumpkin: 12_000, sunflower: 60_000, rice: 300_000, melon: 1.5e6, dragonfruit: 8e6, starfruit: 50e6, moonflower: 400e6, goldlotus: 3e9 };
const UNLOCK_AT: Record<CropId, number> = { carrot: 0, tulip: 1, strawberry: 2, tomato: 5, pumpkin: 9, sunflower: 13, rice: 17, melon: 21, dragonfruit: 25, starfruit: 30, moonflower: 36, goldlotus: 42 };

export const RANK_BONUS = 0.02;
export const TOP_RANK = 49;
export const BY_HAND = 3;
export const rankAt = (rank: number) => Math.round(20 * 1.4 ** rank);
const rankPrize = (rank: number) => Math.round(200 * 1.45 ** rank);
export const orderPay = (level: number) => 1.5 + level / 10;

const TICK = 0.2;
const PACE = 0.7;
const GOLD_EVERY = 120;
const MOST_GOLD = 4;
export const goldWorth = (level: number) => 8 * 1.1 ** level;
const [CLOSE, COARSE] = [300, 5];
export const LONGEST = 3600;

export interface Order { crop: CropId; n: number }
export interface Acre {
  plots: Record<string, Plot>; lots: number[]; crew: Partial<Record<Role, number>>; seed: CropId;
  crate: Partial<Record<CropId, number>>; picked: number; rank: number; order: Order | null; crops: Partial<Record<CropId, number>>;
}
export const newAcre = (): Acre => ({ plots: {}, lots: [0], crew: {}, seed: 'carrot', crate: {}, picked: 0, rank: 0, order: null, crops: { carrot: 1, tulip: 1, strawberry: 1 } });

interface Shift { cells: string[]; owe: number; wait: number; from: [number, number] }
const middle = (cell: string) => cell.split(',').map(Number) as [number, number];

export class Farm {
  shifts = Object.fromEntries(ROLES.map(({ id }) => [id, { cells: [], owe: 0, wait: 0, from: [16, 27] }])) as unknown as Record<Role, Shift>;
  worked: (role: Role, cells: string[]) => void = () => {};
  private due = 0;
  private shine = 0;
  private skipping = false;
  private cells: string[] = [];
  private known = 0;

  constructor(private life: Life) {}

  get s() { return this.life.s.farm; }
  level(role: Role) { return this.s.crew[role] ?? 0; }

  owns(x: number, y: number) { return this.s.lots.some((i) => { const { cx, cy, w, h } = LOTS[i]; return x >= cx && y >= cy && x < cx + w && y < cy + h; }); }
  private get land() {
    if (this.known !== this.s.lots.length) {
      this.known = this.s.lots.length;
      this.cells = this.s.lots.flatMap((i) => { const { cx, cy, w, h } = LOTS[i]; return Array.from({ length: w * h }, (_, k) => `${cx + (k % w)},${cy + Math.floor(k / w)}`); });
    }
    return this.cells;
  }

  // The farm level each step waits for, so gold alone never finishes the farm.
  needs(from: number, step: number, steps: number) { return steps < 2 ? from : Math.round(from + ((TOP_RANK - from) * step) / (steps - 1)); }
  get landNeeds() { return this.needs(3, this.s.lots.length - 1, LOTS.length - 1); }
  frogNeeds(role: Role, level = this.level(role)) { return this.needs(ROLES.find((r) => r.id === role)!.from, level, TOP_FROG); }
  cropNeeds(crop: CropId, level = this.cropLevel(crop)) { return this.needs(UNLOCK_AT[crop], level, TOP_CROP); }

  get landPrice() { return Math.round(FIRST_LAND * LAND_RATE ** (this.s.lots.length - 1)); }
  get full() { return this.s.lots.length >= LOTS.length; }
  buyLand(i = LOTS.findIndex((_, k) => !this.s.lots.includes(k))) {
    if (i < 0 || this.s.lots.includes(i) || this.s.rank < this.landNeeds || !this.life.pay(this.landPrice)) return false;
    this.s.lots.push(i);
    this.life.finish('land');
    this.grew();
    return true;
  }

  frogPrice(role: Role, level = this.level(role)) { return Math.round(ROLES.find((r) => r.id === role)!.price * FROG_RATE ** level); }
  hire(role: Role) {
    if (this.level(role) >= TOP_FROG || this.s.rank < this.frogNeeds(role) || !this.life.pay(this.frogPrice(role))) return false;
    this.s.crew[role] = this.level(role) + 1;
    this.life.finish('frog');
    if (ROLES.every(({ id }) => this.level(id))) this.life.finish('crew');
    this.grew();
    return true;
  }

  cropLevel(crop: CropId) { return this.s.crops[crop] ?? 0; }
  get crops() { return CROPS.filter((crop) => this.cropLevel(crop)); }
  get nextCrop() { return CROPS.find((crop) => !this.cropLevel(crop)); }
  taste(id: string, level = this.s.crops[id as CropId] ?? 1) { return TASTE ** (level - 1); }
  cropPrice(crop: CropId, level = this.cropLevel(crop)) { return Math.round(UNLOCK[crop] * CROP_RATE ** level); }
  raise(crop: CropId) {
    const level = this.cropLevel(crop);
    if (level >= TOP_CROP || this.s.rank < this.cropNeeds(crop) || !this.life.pay(this.cropPrice(crop))) return false;
    this.s.crops[crop] = level + 1;
    if (!level) { this.life.finish('crop'); this.s.seed = crop; }
    this.grew();
    return true;
  }

  get done() {
    const { levels } = this.life.s;
    const has = (from: Partial<Record<string, number>>) => Object.values(from).reduce<number>((sum, n) => sum + n!, 0);
    const all = LOTS.length + ROLES.length * TOP_FROG + CROPS.length * TOP_CROP + UPGRADES.reduce((sum, { top }) => sum + top, 0);
    return (this.s.lots.length + has(this.s.crew) + has(this.s.crops) + has(levels)) / all;
  }
  grew() {
    if (this.done >= 1) this.life.secret('farm');
    this.life.touch();
  }

  choose(seed: CropId) { this.s.seed = seed; this.life.touch(); }
  private get seed(): CropId | undefined {
    const cost = (crop: CropId) => ITEMS[`${crop}-seed`].buy!;
    if (cost(this.s.seed) <= this.life.s.coins) return this.s.seed;
    return this.crops.filter((c) => cost(c) <= this.life.s.coins && cost(c) < cost(this.s.seed)).sort((a, b) => cost(b) - cost(a))[0];
  }

  get crated() { return Object.values(this.s.crate).reduce((sum, n) => sum + n!, 0); }
  get crateWorth() { return (Object.entries(this.s.crate) as [CropId, number][]).reduce((sum, [crop, n]) => sum + n * this.life.worth(crop), 0); }
  emptyCrate() {
    const coins = this.crateWorth;
    if (!coins) return 0;
    this.s.crate = {};
    this.life.finish('sell');
    this.life.sold(coins);
    this.life.touch();
    return coins;
  }

  get order() {
    const { crop, n } = (this.s.order ??= this.newOrder());
    return { crop, n, pay: Math.round(orderPay(this.life.level('orders')) * n * this.life.worth(crop)) };
  }
  private newOrder(): Order {
    const good = this.crops.filter((c) => c !== this.s.order?.crop).slice(-3);
    const crop = good[Math.floor(Math.random() * good.length)];
    const n = Math.round((4 + Math.random() * 4) * (1 + this.s.lots.length * 0.75 + rate('pick', this.level('pick')) * 3));
    return { crop, n };
  }
  swapOrder() { this.s.order = this.newOrder(); this.life.touch(); }
  get ready() { return (this.s.crate[this.order.crop] ?? 0) + this.life.count(this.order.crop); }
  fillOrder() {
    const { crop, n, pay } = this.order;
    if (this.ready < n) return false;
    const boxed = Math.min(n, this.s.crate[crop] ?? 0);
    this.s.crate[crop] = (this.s.crate[crop] ?? 0) - boxed;
    if (n > boxed) this.life.take(crop, n - boxed);
    this.life.finish('order');
    this.life.sold(pay);
    this.s.order = this.newOrder();
    this.life.touch();
    return pay;
  }

  get nextRank() { return rankAt(this.s.rank); }
  count(crop: CropId, n: number, byHand = false) { this.learn(harvest(crop) * n * (byHand ? BY_HAND : 1)); }
  private learn(points: number) {
    this.s.picked += points;
    while (this.s.rank < TOP_RANK && this.s.picked >= this.nextRank) {
      const prize = rankPrize(this.s.rank++);
      this.life.gain(prize);
      this.life.cheer(`Farm level ${this.s.rank + 1}`, prize);
    }
  }

  tick(dt: number) {
    this.due += dt;
    if (this.due < TICK) return;
    const { coins } = this.life.s;
    this.step(this.due);
    this.due = 0;
    if (this.life.s.coins !== coins) this.life.trickle();
  }

  private step(dt: number) {
    let gold = 0;
    this.shine += dt;
    for (const at in this.s.plots) if (this.s.plots[at].gold) gold++;
    for (const at in this.s.plots) {
      const plot = this.s.plots[at];
      if (!plot.wet) continue;
      const next = age(plot, dt)!;
      if (next.stage === RIPE && plot.stage < RIPE && gold < MOST_GOLD && this.shine > GOLD_EVERY) { next.gold = true; gold++; this.shine = 0; }
      this.s.plots[at] = next;
    }
    for (const { id } of ROLES) if (this.level(id)) this.shift(id, dt);
  }

  private wants(role: Role, cell: string) {
    const plot = this.s.plots[cell];
    if (role === 'dig') return !plot;
    if (!plot) return false;
    if (role === 'plant') return !plot.crop;
    if (role === 'water') return Boolean(plot.crop) && !plot.wet && plot.stage < RIPE;
    return Boolean(plot.crop) && plot.stage >= RIPE && !plot.gold;
  }

  private shift(role: Role, dt: number) {
    const shift = this.shifts[role];
    const fast = rate(role, this.level(role));
    shift.owe += fast * dt;
    shift.wait += dt;
    if (role === 'sell') {
      const n = Math.floor(shift.owe);
      shift.owe -= n;
      if (n) this.sellSome(n);
      return;
    }
    if (shift.cells.length) {
      if (shift.owe < shift.cells.length || shift.wait < PACE) return;
      const done = shift.cells.filter((cell) => this.wants(role, cell) && this.work(role, cell));
      if (done.length && !this.skipping) this.worked(role, done);
      shift.owe -= shift.cells.length;
      shift.from = middle(shift.cells[shift.cells.length - 1]);
    }
    shift.owe = Math.min(shift.owe, 1);
    shift.wait = 0;
    const [x, y] = shift.from;
    const near = (cell: string) => { const [cx, cy] = middle(cell); return Math.abs(cx - x) + Math.abs(cy - y) * 1.5; };
    shift.cells = this.land.filter((cell) => this.wants(role, cell)).map((cell) => [near(cell), cell] as const).sort((a, b) => a[0] - b[0])
      .slice(0, Math.max(1, Math.floor(fast * Math.max(PACE, dt)))).map(([, cell]) => cell);
  }

  private work(role: Exclude<Role, 'sell'>, cell: string) {
    const plot = this.s.plots[cell];
    const seed = role === 'plant' ? this.seed : undefined;
    if (role === 'plant') {
      if (!seed) return false;
      this.life.s.coins -= ITEMS[`${seed}-seed`].buy!;
    }
    this.s.plots[cell] = tend(plot, role, seed, { pace: this.life.boost.pace, auto: false })!;
    if (role === 'pick') {
      const n = this.life.luck();
      this.s.crate[plot.crop!] = (this.s.crate[plot.crop!] ?? 0) + n;
      this.count(plot.crop!, n);
    }
    return true;
  }

  private sellSome(n: number) {
    const keep = this.seed ? this.order.n : 0;
    for (const crop of [...CROPS].reverse()) {
      const spare = (this.s.crate[crop] ?? 0) - (crop === this.order.crop ? keep : 0);
      const take = Math.min(n, spare);
      if (take <= 0) continue;
      this.s.crate[crop]! -= take;
      this.life.sold(take * this.life.worth(crop));
      n -= take;
      if (!n) return;
    }
  }

  get jar() { return JAR * JAR_RATE ** this.life.level('jar'); }

  // Plays the time away for real, up to an hour and up to what the coin jar holds. Watered plants keep growing for all of it.
  away(seconds: number) {
    const { s } = this.life;
    const { coins: before, made } = s;
    const worth = this.crateWorth;
    const real = Math.min(seconds, LONGEST);
    this.skipping = true;
    for (let t = 0; t < real;) { const dt = Math.min(t < CLOSE ? 1 : COARSE, real - t); this.step(dt); t += dt; }
    this.skipping = false;
    if (seconds > real) for (const [at, plot] of Object.entries(this.s.plots)) if (plot.wet) this.s.plots[at] = age(plot, seconds - real)!;
    const most = worth + this.jar;
    s.coins = Math.min(s.coins, before + most);
    s.made = made;
    const room = most - Math.max(0, s.coins - before);
    const extra = room / Math.max(1, this.crateWorth);
    if (extra < 1) for (const crop of CROPS) if (this.s.crate[crop]) this.s.crate[crop] = Math.floor(this.s.crate[crop]! * extra);
    return s.coins - before;
  }
}
