import { CROPS, RIPE, TOP_PACE, age, growth, inSoil, replot, tend, type Boost, type Chore, type CropId, type Plot } from './garden';
import { Farm, goldAt, goldWorth, newAcre, orderPay, rankAt, speedAt, type Acre } from './farm';
import { Tale, newTale } from './tale';
import { Cards, newDeck } from './cards';
import { GRANDEST, galleryBoost, liftPrice, printPay, printPrice } from './prints';
import { SECRETS, STICKER_PRICE, giftById } from './gifts';
import { DRAW, type Drawing } from './wire';

export const DRINKS = ['espresso', 'latte', 'matcha', 'rosematcha', 'tea', 'cocoa', 'boba', 'icedcoffee'] as const;
export const TREATS = ['croissant', 'muffin', 'cookie', 'cheesecake', 'macaron', 'numansom'] as const;

export type ItemId =
  | 'hoe' | 'can'
  | `${CropId}-seed` | CropId | 'apple' | 'egg' | 'milk'
  | 'cake' | 'soup' | 'eggs' | 'pie' | 'crumble'
  | (typeof DRINKS)[number] | (typeof TREATS)[number];

export const ITEMS: Record<ItemId, { name: string; kind: 'tool' | 'seed' | 'good' | 'food'; sell?: number; buy?: number }> = {
  hoe: { name: 'Hoe', kind: 'tool' },
  can: { name: 'Watering can', kind: 'tool' },
  'carrot-seed': { name: 'Carrot seeds', kind: 'seed', buy: 2 },
  'tulip-seed': { name: 'Tulip bulbs', kind: 'seed', buy: 4 },
  'strawberry-seed': { name: 'Strawberry seeds', kind: 'seed', buy: 12 },
  'tomato-seed': { name: 'Tomato seeds', kind: 'seed', buy: 40 },
  'pumpkin-seed': { name: 'Pumpkin seeds', kind: 'seed', buy: 40 },
  'sunflower-seed': { name: 'Sunflower seeds', kind: 'seed', buy: 110 },
  'rice-seed': { name: 'Rice seeds', kind: 'seed', buy: 250 },
  'melon-seed': { name: 'Melon seeds', kind: 'seed', buy: 700 },
  'dragonfruit-seed': { name: 'Dragon fruit seeds', kind: 'seed', buy: 5000 },
  'starfruit-seed': { name: 'Starfruit seeds', kind: 'seed', buy: 14000 },
  'moonflower-seed': { name: 'Moonflower seeds', kind: 'seed', buy: 12000 },
  'goldlotus-seed': { name: 'Golden lotus seeds', kind: 'seed', buy: 30000 },
  carrot: { name: 'Carrot', kind: 'good', sell: 6 },
  tulip: { name: 'Tulip', kind: 'good', sell: 12 },
  strawberry: { name: 'Strawberry', kind: 'good', sell: 8 },
  tomato: { name: 'Tomato', kind: 'good', sell: 35 },
  pumpkin: { name: 'Pumpkin', kind: 'good', sell: 470 },
  sunflower: { name: 'Sunflower', kind: 'good', sell: 1800 },
  rice: { name: 'Jasmine rice', kind: 'good', sell: 4500 },
  melon: { name: 'Melon', kind: 'good', sell: 15000 },
  dragonfruit: { name: 'Dragon fruit', kind: 'good', sell: 11500 },
  starfruit: { name: 'Starfruit', kind: 'good', sell: 38000 },
  moonflower: { name: 'Moonflower', kind: 'good', sell: 500000 },
  goldlotus: { name: 'Golden lotus', kind: 'good', sell: 1270000 },
  apple: { name: 'Apple', kind: 'good', sell: 2 },
  egg: { name: 'Egg', kind: 'good', sell: 3 },
  milk: { name: 'Milk', kind: 'good', sell: 3 },
  cake: { name: 'Strawberry cake', kind: 'food', sell: 60 },
  soup: { name: 'Carrot soup', kind: 'food', sell: 30 },
  eggs: { name: 'Tomato eggs', kind: 'food', sell: 130 },
  pie: { name: 'Pumpkin pie', kind: 'food', sell: 900 },
  crumble: { name: 'Apple crumble', kind: 'food', sell: 14 },
  espresso: { name: 'Espresso', kind: 'food', buy: 12 },
  latte: { name: 'Latte', kind: 'food', buy: 18 },
  matcha: { name: 'Matcha latte', kind: 'food', buy: 20 },
  rosematcha: { name: 'Rose matcha', kind: 'food', buy: 25 },
  tea: { name: 'Honey tea', kind: 'food', buy: 14 },
  cocoa: { name: 'Cocoa', kind: 'food', buy: 16 },
  boba: { name: 'Boba', kind: 'food', buy: 22 },
  icedcoffee: { name: 'Iced milk coffee', kind: 'food', buy: 18 },
  croissant: { name: 'Croissant', kind: 'food', buy: 15 },
  muffin: { name: 'Blueberry muffin', kind: 'food', buy: 12 },
  cookie: { name: 'Cookie', kind: 'food', buy: 8 },
  cheesecake: { name: 'Cheesecake', kind: 'food', buy: 28 },
  macaron: { name: 'Macaron', kind: 'food', buy: 10 },
  numansom: { name: 'Num ansom', kind: 'food', buy: 12 },
};

export const RECIPES: { makes: ItemId; needs: Partial<Record<ItemId, number>> }[] = [
  { makes: 'soup', needs: { carrot: 2 } },
  { makes: 'crumble', needs: { apple: 2, milk: 1 } },
  { makes: 'eggs', needs: { tomato: 2, egg: 1 } },
  { makes: 'cake', needs: { strawberry: 2, egg: 1, milk: 1 } },
  { makes: 'pie', needs: { pumpkin: 1, egg: 1, milk: 1 } },
];

export const EXTRAS: { id: string; name: string; price: number }[] = [
  { id: 'lights', name: 'Fairy lights', price: 80 },
];

const times = (n: number) => `×${short(n)}`;
export const VALUE = 1.1;
export const JAR = 2000;
export const JAR_RATE = 2.5;
export const UPGRADES = [
  { id: 'value', name: 'Sweeter crops', price: 200, rate: 2.2, top: 34, says: 'Crops sell for', gives: (n: number) => times(VALUE ** n) },
  { id: 'pace', name: 'Quick roots', price: 500, rate: 8, top: 11, says: 'Grows', gives: (n: number) => times(1.15 ** n) },
  { id: 'lucky', name: 'Lucky hands', price: 800, rate: 10, top: 10, says: 'Chance of two', gives: (n: number) => `${n * 10}%` },
  { id: 'golden', name: 'Golden touch', price: 1000, rate: 10, top: 10, says: 'Golden crops pay', gives: (n: number) => times(goldWorth(n)) },
  { id: 'orders', name: 'Happy customers', price: 1000, rate: 10, top: 10, says: 'Orders pay', gives: (n: number) => times(orderPay(n)) },
  { id: 'jar', name: 'Coin jar', price: 2000, rate: 3, top: 20, says: 'Frogs save while you are away', gives: (n: number) => short(JAR * JAR_RATE ** n) },
  { id: 'can', name: 'Bigger can', price: 150, rate: 2.5, top: 8, says: 'Holds', gives: (n: number) => `${12 + n * 8}` },
  { id: 'wide', name: 'Wide tools', price: 5000, rate: 40, top: 3, says: 'Squares at once', gives: (n: number) => `${1 + n * 2}` },
  { id: 'auto', name: 'Sprinkler', price: 50_000, rate: 1, top: 1, says: 'Your seeds get watered', gives: (n: number) => (n ? 'by themselves' : 'by hand') },
] as const;
export type UpgradeId = (typeof UPGRADES)[number]['id'];

export function short(n: number) {
  for (const [size, mark] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e4, 'K']] as const) {
    if (n < size) continue;
    const unit = mark === 'K' ? 1e3 : size;
    return `${+(Math.floor((n / unit) * 10) / 10).toFixed(1)}${mark}`;
  }
  return n < 100 && n % 1 ? n.toFixed(1) : Math.floor(n).toLocaleString('en');
}

export function lasts(seconds: number) {
  const [n, unit] = seconds < 100 ? [seconds, 'second'] : seconds < 5400 ? [seconds / 60, 'minute'] : seconds < 129_600 ? [seconds / 3600, 'hour'] : [seconds / 86_400, 'day'];
  const about = +n.toFixed(n < 10 && unit !== 'second' && unit !== 'minute' ? 1 : 0);
  return `${about} ${unit}${about === 1 ? '' : 's'}`;
}

export const DRESSES = [
  { name: 'White', main: '#fdf9f6', shade: '#dcd2de' },
  { name: 'Pink', main: '#f5a9ba', shade: '#d97f98' },
  { name: 'Butter', main: '#f6e08f', shade: '#d8b95f' },
  { name: 'Sage', main: '#a6d0a2', shade: '#7dac80' },
  { name: 'Lilac', main: '#c3b5ea', shade: '#9c8bcc' },
];

export const GOALS = [
  ['look', 'View every painting'], ['gift', 'Get your free balloon at the gift shop'], ['crate', 'Open your free crate behind the gift shop'], ['farm', 'Pick the crops on your farm'], ['cafe', 'Order a treat at the café'], ['print', 'Buy your first print'], ['dig', 'Dig a patch'], ['plant', 'Plant a seed'], ['fill', 'Fill the can at the pond'], ['water', 'Water your seed'],
  ['pick', 'Pick it when it is ripe'], ['cook', 'Cook in the kitchen'], ['sleep', 'Sleep in your bed after 8 pm'],
  ['sell', 'Sell something at the shop'], ['upgrade', 'Buy an upgrade at the shop'], ['draw', 'Paint something on the easel'],
  ['frog', 'Hire a frog'], ['grand', 'Make a print grander'], ['land', 'Buy more land'], ['crop', 'Unlock a new crop'], ['order', 'Fill an order'], ['crew', 'Hire all five frogs'],
] as const;

const DAWN = 7 * 60;
const LATE = 26 * 60;
const BEDTIME = 20 * 60;
const LOOK_FIRST = 50;
const LOOK_SPREAD = 300;
const LOOK_TOUR = 25_000;
const LOOK_AGAIN = 0.05;
const LOOK_NEW = 12_000;
export const WELCOME = { coins: 10_000, bars: 5, seeds: { 'carrot-seed': 20, 'tulip-seed': 20, 'strawberry-seed': 20 } } as const;
const GALLERY_AWAY = 8 * 3600;
const NIGHT = 480;
export const MOST = 999e12;
const SCALE = 3;
const MAP = 2;
const OLD_GOLD = 250_000;
export const KEY = 'ashleymc-home';

interface State {
  scale: number; map: number;
  day: number; minute: number; coins: number; can: number;
  bag: Partial<Record<ItemId, number>>; held: ItemId;
  plots: Record<string, Plot>;
  picked: string[]; owned: string[]; done: string[]; lit: string[];
  dress: number; dressed: boolean; vase: boolean;
  levels: Partial<Record<UpgradeId, number>>; on: string[]; stickers: string[]; prints: string[]; print: number; grades: Record<string, number>;
  met: boolean; welcomed: boolean; seen: string[]; secrets: string[]; tally: Record<string, number>; drawings: Drawing[]; sketch: string;
  farm: Acre; looked: string[]; looks: number; made: number; at: number;
  tale: ReturnType<typeof newTale>;
  cards: ReturnType<typeof newDeck>;
}

const fresh = (): State => ({
  scale: SCALE, map: MAP,
  day: 1, minute: DAWN, coins: 15, can: 0,
  bag: { hoe: 1, can: 1, 'carrot-seed': 5, 'strawberry-seed': 3, 'tulip-seed': 3 }, held: 'hoe',
  plots: {}, picked: [], owned: [], done: [], lit: ['fire'], dress: 0, dressed: false, vase: false,
  levels: {}, on: [], stickers: [], prints: [], print: 0, grades: {}, met: false, welcomed: false, seen: [], secrets: [], tally: {}, drawings: [], sketch: '',
  farm: newAcre(), looked: [], looks: 0, made: 0, at: Date.now(),
  tale: newTale(),
  cards: newDeck(),
});

function mend<S extends object>(base: S, saved: unknown): S {
  const fits = Object.entries(saved ?? {}).filter(([key, value]) => {
    const want = base[key as keyof S];
    return value !== null && (want === undefined || (typeof value === typeof want && Array.isArray(value) === Array.isArray(want)));
  });
  return { ...base, ...Object.fromEntries(fits) };
}

const sound = (plot?: Partial<Plot>) => Boolean(plot) && Number.isFinite(plot!.stage) && Number.isFinite(plot!.left) && (plot!.crop === undefined || CROPS.includes(plot!.crop));

function read(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    const base = fresh();
    if (!saved || typeof saved.day !== 'number' || !saved.bag || !saved.plots) return base;
    const on = saved.on ?? (saved.owned?.includes('bow') ? ['bow'] : []);
    const plots = Object.fromEntries(Object.entries(saved.plots).map(([at, plot]) => [saved.map === MAP ? at : replot(at), plot] as const).filter(([at, plot]) => { if (!sound(plot as Plot)) return false; const [x, y] = at.split(','); return inSoil(Number(x), Number(y)); }));
    const life = mend(base, { ...saved, map: MAP, plots, on, tale: mend(base.tale, saved.tale), farm: mend(base.farm, saved.farm), cards: mend(base.cards, saved.cards) });
    life.farm.plots = Object.fromEntries(Object.entries(life.farm.plots).filter(([, plot]) => sound(plot)));
    for (const key of ['coins', 'made'] as const) life[key] = Math.max(0, Math.min(MOST, life[key]));
    return saved.scale === SCALE ? life : rescale(life, saved);
  } catch { return fresh(); }
}

// Saves from before the current prices keep everything bought, but their gold is cut to fit.
function rescale(life: State, saved: object): State {
  try { localStorage.setItem(`${KEY}-before${(saved as State).scale ?? ''}`, JSON.stringify(saved)); } catch { /* private browsing */ }
  const { farm } = life;
  const grown = [...Object.keys(life.bag), ...Object.keys(farm.crate), farm.seed, ...[...Object.values(life.plots), ...Object.values(farm.plots)].map((plot) => plot.crop)].map((id) => id?.replace('-seed', ''));
  for (const crop of CROPS) if (grown.includes(crop)) farm.crops[crop] ??= 1;
  for (const { id, top } of UPGRADES) if (life.levels[id]) life.levels[id] = Math.min(top, life.levels[id]!);
  farm.order = null;
  farm.picked = farm.rank ? rankAt(farm.rank - 1) : 0;
  return { ...life, scale: SCALE, coins: Math.min(life.coins, OLD_GOLD), made: Math.min(life.made, OLD_GOLD) };
}

export interface Shared {
  plots: Record<string, Plot>;
  lit: string[];
  drawings: Drawing[];
  hang(ink: string): void;
  aged: number;
  ready(): boolean;
  send(at: string, kind: Chore, crop: CropId | undefined, boost: Boost): void;
  flip(lamp: string, on: boolean): void;
}

export class Life {
  s = read();
  changed: () => void = () => {};
  found: (secret: (typeof SECRETS)[number]) => void = () => {};
  cheer: (title: string, coins: number, bars: number) => void = () => {};
  trickle: () => void = () => {};
  private unsaved = 0;
  private due = 0;
  onFarm = false;
  inCafe = false;
  dirty = false;
  farm = new Farm(this);
  tale = new Tale(this);
  cards = new Cards(this);
  gossip: () => void = () => {};
  gave: (item: ItemId, at: [number, number]) => void = () => {};
  pieces: string[] = [];
  private lastPick: Record<string, number> = {};
  shared: Shared | null = null;

  constructor(private keep = true) {}

  // Seconds since any tab last saved, so two open tabs are never paid for the same time.
  get idle() { return Math.max(0, (Date.now() - this.s.at) / 1000); }
  reload() { this.s = read(); this.changed(); }
  touch() { this.changed(); this.save(); }
  save() {
    this.unsaved = 0;
    if (!this.keep) return;
    this.s.at = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* private browsing */ }
  }

  count(id: ItemId) { return this.s.bag[id] ?? 0; }
  give(id: ItemId, n = 1) { this.s.bag[id] = this.count(id) + n; this.touch(); }
  take(id: ItemId, n = 1) {
    if (this.count(id) < n) return false;
    this.s.bag[id] = this.count(id) - n;
    if (!this.s.bag[id]) { delete this.s.bag[id]; if (this.s.held === id) this.s.held = 'hoe'; }
    this.touch();
    return true;
  }
  hold(id: ItemId) { if (this.count(id)) { this.s.held = id; this.touch(); } }
  get items() { return (Object.keys(ITEMS) as ItemId[]).filter((id) => this.count(id)); }

  get drawings() { return (this.shared ?? this.s).drawings.slice(0, DRAW.keep); }
  hangUp(ink: string) {
    this.finish('draw');
    if (this.shared) { this.shared.hang(ink); return; }
    this.s.sketch = '';
    this.s.drawings = [{ id: String(Date.now()), ink }, ...this.s.drawings].slice(0, DRAW.keep);
    this.touch();
  }

  get field() { return this.shared?.plots ?? this.s.plots; }
  get plots() { return this.onFarm ? this.s.farm.plots : this.field; }

  welcome() {
    if (this.s.welcomed) return false;
    this.s.welcomed = true;
    const given = this.farm.start();
    if (given) {
      this.s.cards.bars += WELCOME.bars;
      for (const [id, n] of Object.entries(WELCOME.seeds) as [ItemId, number][]) this.s.bag[id] = this.count(id) + n;
      this.gain(WELCOME.coins);
      this.finish('frog');
    }
    this.touch();
    return given;
  }

  finish(goal: string) { if (!this.s.done.includes(goal)) { this.s.done.push(goal); this.touch(); } }
  get goal() {
    if (this.inCafe && this.s.done.includes('cafe') && this.tale.hint) return this.tale.hint;
    const next = GOALS.find(([id]) => !this.s.done.includes(id))?.[1];
    if (next === GOALS[0][1]) return `${next}, ${this.pieces.filter((id) => this.s.seen.includes(id)).length} of ${this.pieces.length}${this.lure}`;
    if (next || !this.unlooked.length) return next;
    return `Paintings today ${this.pieces.length - this.unlooked.length} of ${this.pieces.length}${this.lure}`;
  }

  get night() { return Math.max(0, Math.min(1, (this.s.minute - 18 * 60) / 120)); }
  get dusk() { return Math.max(0, 1 - Math.abs(this.s.minute - 18.5 * 60) / 100); }
  get clock() {
    const at = Math.floor(this.s.minute / 10) * 10;
    const h = Math.floor(at / 60);
    return `${h % 12 || 12}:${String(at % 60).padStart(2, '0')} ${h < 12 || h > 23 ? 'am' : 'pm'}`;
  }

  tickShared(now = performance.now()) {
    if (!this.shared) return;
    const { plots, aged } = this.shared;
    const dt = (now - aged) / 1000;
    this.shared.aged = now;
    for (const [at, plot] of Object.entries(plots)) {
      const next = age(plot, dt);
      if (next) plots[at] = next;
      else delete plots[at];
    }
  }

  tick(dt: number) {
    const before = this.clock;
    this.s.minute = Math.min(LATE, this.s.minute + dt * 2);
    if (this.tale.tick() && !this.inCafe) this.gossip();
    this.unsaved += dt;
    this.due += dt;
    let grew = false;
    if (this.due > 0.2) {
      for (const [at, plot] of Object.entries(this.s.plots)) {
        if (!plot.wet) continue;
        const next = age(plot, this.due)!;
        this.s.plots[at] = next;
        if (!next.wet) grew = true;
      }
      this.due = 0;
    }
    if (before !== this.clock || grew) this.changed();
    if (grew || this.unsaved > 10) this.save();
  }

  get sleepy() { return this.s.minute >= BEDTIME; }
  sleep() {
    if (!this.sleepy) return;
    for (const plots of [this.s.plots, this.s.farm.plots]) for (const [at, plot] of Object.entries(plots)) if (plot.wet) plots[at] = age(plot, NIGHT)!;
    this.s.made = 0;
    this.s.day++;
    this.s.minute = DAWN;
    this.s.picked = [];
    this.s.looked = [];
    this.finish('sleep');
    this.touch();
  }

  daily(id: string) { return !this.s.picked.includes(id); }
  gather(id: string, item: ItemId) {
    if (!this.daily(id)) return false;
    this.s.picked.push(id);
    this.give(item);
    return true;
  }

  private get seed(): ItemId | undefined {
    if (ITEMS[this.s.held].kind === 'seed') return this.s.held;
    return this.items.find((id) => ITEMS[id].kind === 'seed');
  }

  job(at: string): { kind: Chore | 'dry'; label: string } | null {
    if (!this.onFarm && this.shared && !this.shared.ready()) return null;
    const plot = this.plots[at];
    if (!plot) return { kind: 'dig', label: 'Dig' };
    if (!plot.crop) return this.seed ? { kind: 'plant', label: `Plant ${ITEMS[this.seed].name.toLowerCase()}` } : null;
    if (plot.stage >= RIPE) return { kind: 'pick', label: `Pick ${plot.gold ? 'golden ' : ''}${ITEMS[plot.crop].name.toLowerCase()}` };
    if (plot.wet) return null;
    return this.s.can ? { kind: 'water', label: 'Water' } : { kind: 'dry', label: 'Can is empty' };
  }

  work(at: string): CropId | undefined {
    const job = this.job(at);
    if (!job || job.kind === 'dry') return;
    const { kind } = job;
    const before = this.plots[at];
    const seed = kind === 'plant' ? this.seed! : undefined;
    const crop = seed ? (seed.replace('-seed', '') as CropId) : before?.crop;
    this.plots[at] = tend(before, kind, crop, this.boost)!;
    if (kind === 'dig') this.s.held = 'hoe';
    if (seed) { this.s.held = seed; this.take(seed); }
    if (kind === 'water') { this.s.can--; this.s.held = 'can'; }
    if (kind === 'pick') {
      const n = this.luck();
      this.lastPick[at] = n;
      this.give(crop!, n);
      if (this.onFarm) this.farm.count(crop!, n, true);
    }
    // Other people may have done the earlier steps in the shared garden.
    for (const step of ['dig', 'plant', 'water', 'pick']) {
      if (step === 'water' && kind === 'pick') this.finish('fill');
      this.finish(step);
      if (step === kind) break;
    }
    this.touch();
    if (!this.onFarm) this.shared?.send(at, kind, crop, this.boost);
    return kind === 'pick' ? crop : undefined;
  }

  undo(kind: Chore, crop?: CropId, at = '') {
    if (kind === 'plant') this.give(`${crop!}-seed`);
    if (kind === 'pick') this.take(crop!, Math.min(this.count(crop!), this.lastPick[at] ?? 1));
    if (kind === 'water') { this.s.can = Math.min(this.canSize, this.s.can + 1); this.touch(); }
  }

  fill() { this.s.can = this.canSize; this.s.held = 'can'; this.finish('fill'); this.touch(); }

  canCook(needs: Partial<Record<ItemId, number>>) { return Object.entries(needs).every(([id, n]) => this.count(id as ItemId) >= n!); }
  cook(makes: ItemId) {
    const recipe = RECIPES.find((r) => r.makes === makes)!;
    if (!this.canCook(recipe.needs)) return false;
    for (const [id, n] of Object.entries(recipe.needs)) this.take(id as ItemId, n);
    this.give(makes);
    this.finish('cook');
    return true;
  }

  luck() { return Math.random() < this.level('lucky') * 0.1 ? 2 : 1; }
  level(id: UpgradeId) { return this.s.levels[id] ?? 0; }
  get canSize() { return 12 + this.level('can') * 8; }
  grows(crop: CropId) { return lasts(growth(crop) / this.boost.pace); }
  get boost(): Boost { return { pace: Math.min(TOP_PACE, 1.15 ** this.level('pace') * speedAt(this.s.farm.rank)), auto: this.level('auto') > 0 }; }
  upgradePrice(id: UpgradeId, level = this.level(id)) { const { price, rate } = UPGRADES.find((u) => u.id === id)!; return Math.round(price * rate ** level); }
  upgrade(id: UpgradeId) {
    if (this.level(id) >= UPGRADES.find((u) => u.id === id)!.top || !this.pay(this.upgradePrice(id))) return false;
    this.s.levels[id] = this.level(id) + 1;
    this.finish('upgrade');
    this.farm.grew();
    return true;
  }
  // Every farm level makes everything she earns bigger.
  get amp() { return goldAt(this.s.farm.rank); }
  worth(id: ItemId, level?: number) { return Math.floor((ITEMS[id].sell ?? 0) * this.farm.taste(id, level) * VALUE ** this.level('value') * this.amp); }
  gain(coins: number) { this.s.coins = Math.min(MOST, this.s.coins + coins); }
  earn(coins: number) { this.gain(coins); this.touch(); }
  sold(coins: number) { this.gain(coins); this.s.made = Math.min(MOST, this.s.made + coins); }
  pay(price: number) {
    if (this.s.coins < price) return false;
    this.s.coins -= price;
    this.touch();
    return true;
  }

  has(gift: string) { return this.s.owned.includes(gift); }
  on(gift: string) { return this.s.on.includes(gift); }
  buyGift(id: string) {
    const gift = giftById.get(id);
    if (gift?.price === undefined || this.has(id) || !this.pay(gift.price)) return false;
    this.finish('gift');
    this.own(id);
    return true;
  }
  private own(id: string) { if (!this.has(id)) { this.s.owned.push(id); this.put(id, true); } }
  put(id: string, on: boolean) {
    const { slot } = giftById.get(id)!;
    this.s.on = this.s.on.filter((other) => other !== id && (slot === 'magic' || giftById.get(other)?.slot !== slot));
    if (on) this.s.on.push(id);
    this.touch();
  }
  buySticker(id: string) { if (this.s.stickers.includes(id) || !this.pay(STICKER_PRICE)) return false; this.s.stickers.push(id); this.finish('gift'); this.touch(); return true; }
  printPrice(id: string) { return printPrice(Math.max(0, this.pieces.indexOf(id)), this.pieces.length); }
  buyPrint(id: string) { if (this.s.prints.includes(id) || !this.pay(this.printPrice(id))) return false; this.s.prints.push(id); this.finish('print'); this.s.print = this.s.prints.length - 1; this.touch(); return true; }
  grade(id: string) { return this.s.prints.includes(id) ? Math.max(1, Math.min(GRANDEST, Math.floor(this.s.grades[id]) || 1)) : 0; }
  liftPrice(id: string) { return liftPrice(this.printPrice(id), this.grade(id)); }
  lift(id: string) {
    const grade = this.grade(id);
    if (!grade || grade >= GRANDEST || !this.pay(this.liftPrice(id))) return false;
    this.s.grades[id] = grade + 1;
    this.finish('grand');
    if (this.pieces.every((piece) => this.grade(piece) >= GRANDEST)) this.secret('palace');
    this.touch();
    return true;
  }
  printPay(id: string, grade = this.grade(id)) { return printPay(this.printPrice(id), grade) * this.amp; }
  get galleryPay() { return this.pieces.reduce((sum, id) => sum + this.printPay(id), 0); }
  private till = 0;
  private shut = 0;
  collect(dt: number) {
    this.till += this.galleryPay * dt;
    this.shut += dt;
    if (this.shut < 1) return;
    this.shut = 0;
    const coins = Math.floor(this.till);
    if (!coins) return;
    this.till -= coins;
    this.gain(coins);
    this.trickle();
  }
  // The gallery stays open for eight hours after she leaves.
  away(seconds: number) {
    for (const [at, plot] of Object.entries(this.s.plots)) if (plot.wet) this.s.plots[at] = age(plot, seconds)!;
    const coins = Math.floor(this.galleryPay * Math.min(seconds, GALLERY_AWAY));
    this.gain(coins);
    return coins;
  }

  secret(id: string) {
    const secret = SECRETS.find((x) => x.id === id)!;
    if (this.s.secrets.includes(id)) return;
    this.s.secrets.push(id);
    if (secret.gift) this.own(secret.gift);
    this.earn(secret.coins);
    this.found(secret);
  }
  repeat(id: string, secret: string, need: number) {
    this.s.tally[id] = (this.s.tally[id] ?? 0) + 1;
    if (this.s.tally[id] >= need) this.secret(secret);
  }
  get unlooked() { return this.pieces.filter((id) => !this.s.looked.includes(id)); }
  shines(piece: string) { return !this.s.looked.includes(piece); }
  // Every print she owns or makes grander raises what looking pays. Each painting pays a fixed multiple of the last.
  private get grandeur() { return galleryBoost(this.pieces.map((id) => this.grade(id))) * this.amp; }
  lookPay(nth: number, boost = this.grandeur) {
    const n = Math.max(1, this.pieces.length);
    const grow = Math.min(2, LOOK_SPREAD ** (1 / Math.max(1, n - 1)));
    const day = LOOK_TOUR * (1 + (LOOK_AGAIN * this.s.looks) / n) * boost;
    const share = (day * (grow - 1)) / (grow ** n - 1);
    return Math.round(LOOK_FIRST + share * grow ** (nth - 1));
  }
  get tour() { const boost = this.grandeur; return this.pieces.reduce((sum, _, i) => sum + this.lookPay(i + 1, boost), 0); }
  get lure() { return this.nextLook ? `, next +${short(this.nextLook)}` : ''; }
  // The very first look at each painting pays extra.
  private get newness() { return Math.round((LOOK_NEW * this.amp) / Math.max(1, this.pieces.length)); }
  get nextLook() {
    const left = this.unlooked;
    return left.length ? this.lookPay(this.pieces.length - left.length + 1) + (left.every((id) => !this.s.seen.includes(id)) ? this.newness : 0) : 0;
  }
  look(piece: string) {
    if (!this.shines(piece)) return { coins: 0, all: false, streak: 0 };
    this.s.looked.push(piece);
    const first = !this.s.seen.includes(piece);
    if (first) this.s.seen.push(piece);
    if (this.pieces.every((id) => this.s.seen.includes(id))) this.finish('look');
    const all = !this.unlooked.length;
    const streak = this.pieces.length - this.unlooked.length;
    const coins = this.lookPay(streak) + (first ? this.newness : 0);
    this.s.looks++;
    this.s.cards.bars++;
    this.earn(coins);
    if (this.pieces.every((id) => this.s.seen.includes(id))) this.secret('paintings');
    return { coins, all, streak };
  }

  buy(id: ItemId, n = 1) {
    const price = ITEMS[id].buy! * n;
    if (!this.pay(price)) return false;
    this.give(id, n);
    return true;
  }
  sell(id: ItemId, n = 1) {
    if (!ITEMS[id].sell || !this.take(id, n)) return false;
    this.finish('sell');
    this.sold(this.worth(id) * n);
    this.touch();
    return true;
  }
  buyExtra(id: string) {
    const extra = EXTRAS.find((e) => e.id === id)!;
    if (this.s.owned.includes(id) || !this.pay(extra.price)) return false;
    this.s.owned.push(id);
    this.touch();
    return true;
  }

  flip(lamp: string) {
    const home = this.shared ?? this.s;
    const on = !home.lit.includes(lamp);
    home.lit = on ? [...home.lit, lamp] : home.lit.filter((l) => l !== lamp);
    this.touch();
    this.shared?.flip(lamp, on);
    return on;
  }
  lit(lamp: string) { return (this.shared ?? this.s).lit.includes(lamp); }
  wear(i: number) { this.s.dress = i; this.s.dressed = true; this.touch(); }
  setVase() { if (this.take('tulip')) { this.s.vase = true; this.touch(); return true; } return false; }
}
