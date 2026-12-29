import { RIPE, TOP_PACE, age, grow, tend, type Boost, type Chore, type CropId, type Plot } from './garden';
import { PRINT_PRICE, SECRETS, STICKER_PRICE, giftById } from './gifts';
import { DRAW, type Drawing } from './wire';

export type ItemId =
  | 'hoe' | 'can'
  | `${CropId}-seed` | CropId | 'apple' | 'egg' | 'milk'
  | 'cake' | 'soup' | 'eggs' | 'pie' | 'crumble';

export const ITEMS: Record<ItemId, { name: string; kind: 'tool' | 'seed' | 'good' | 'food'; sell?: number; buy?: number }> = {
  hoe: { name: 'Hoe', kind: 'tool' },
  can: { name: 'Watering can', kind: 'tool' },
  'carrot-seed': { name: 'Carrot seeds', kind: 'seed', buy: 2 },
  'tulip-seed': { name: 'Tulip bulbs', kind: 'seed', buy: 3 },
  'tomato-seed': { name: 'Tomato seeds', kind: 'seed', buy: 5 },
  'strawberry-seed': { name: 'Strawberry seeds', kind: 'seed', buy: 7 },
  'pumpkin-seed': { name: 'Pumpkin seeds', kind: 'seed', buy: 9 },
  'sunflower-seed': { name: 'Sunflower seeds', kind: 'seed', buy: 45 },
  'melon-seed': { name: 'Melon seeds', kind: 'seed', buy: 260 },
  'starfruit-seed': { name: 'Starfruit seeds', kind: 'seed', buy: 1800 },
  'moonflower-seed': { name: 'Moonflower seeds', kind: 'seed', buy: 9000 },
  strawberry: { name: 'Strawberry', kind: 'good', sell: 6 },
  carrot: { name: 'Carrot', kind: 'good', sell: 5 },
  tomato: { name: 'Tomato', kind: 'good', sell: 5 },
  pumpkin: { name: 'Pumpkin', kind: 'good', sell: 20 },
  tulip: { name: 'Tulip', kind: 'good', sell: 7 },
  sunflower: { name: 'Sunflower', kind: 'good', sell: 105 },
  melon: { name: 'Melon', kind: 'good', sell: 640 },
  starfruit: { name: 'Starfruit', kind: 'good', sell: 1300 },
  moonflower: { name: 'Moonflower', kind: 'good', sell: 24000 },
  apple: { name: 'Apple', kind: 'good', sell: 2 },
  egg: { name: 'Egg', kind: 'good', sell: 3 },
  milk: { name: 'Milk', kind: 'good', sell: 3 },
  cake: { name: 'Strawberry cake', kind: 'food', sell: 32 },
  soup: { name: 'Carrot soup', kind: 'food', sell: 16 },
  eggs: { name: 'Tomato eggs', kind: 'food', sell: 20 },
  pie: { name: 'Pumpkin pie', kind: 'food', sell: 42 },
  crumble: { name: 'Apple crumble', kind: 'food', sell: 14 },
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

export const UPGRADES = [
  { id: 'value', name: 'Sweeter crops', price: 40, rate: 2.1, top: 25, says: (n: number) => `Crops sell for ×${short(1.3 ** n)}` },
  { id: 'can', name: 'Bigger can', price: 25, rate: 1.9, top: 8, says: (n: number) => `Holds ${12 + n * 8}` },
  { id: 'pace', name: 'Quick roots', price: 60, rate: 2.3, top: 10, says: (n: number) => `Grows ×${short(1.15 ** n)} faster` },
  { id: 'lucky', name: 'Lucky hands', price: 90, rate: 2.4, top: 8, says: (n: number) => `${n * 10}% chance of two` },
  { id: 'wide', name: 'Wide tools', price: 300, rate: 7, top: 3, says: (n: number) => `Works ${1 + n * 2} squares` },
  { id: 'auto', name: 'Sprinkler', price: 900, rate: 1, top: 1, says: (n: number) => (n ? 'Your seeds water themselves' : 'Water by hand') },
] as const;
export type UpgradeId = (typeof UPGRADES)[number]['id'];

export function short(n: number) {
  for (const [size, mark] of [[1e9, 'B'], [1e6, 'M'], [1e4, 'K']] as const) {
    if (n < size) continue;
    const unit = mark === 'K' ? 1e3 : size;
    return `${+(Math.floor((n / unit) * 10) / 10).toFixed(1)}${mark}`;
  }
  return n < 100 && n % 1 ? n.toFixed(1) : Math.floor(n).toLocaleString('en');
}

export const DRESSES = [
  { name: 'White', main: '#fdf9f6', shade: '#dcd2de' },
  { name: 'Pink', main: '#f5a9ba', shade: '#d97f98' },
  { name: 'Butter', main: '#f6e08f', shade: '#d8b95f' },
  { name: 'Sage', main: '#a6d0a2', shade: '#7dac80' },
  { name: 'Lilac', main: '#c3b5ea', shade: '#9c8bcc' },
];

export const GOALS = [
  ['dig', 'Dig a patch'], ['plant', 'Plant a seed'], ['fill', 'Fill the can at the pond'], ['water', 'Water your seed'],
  ['pick', 'Pick it when it is ripe'], ['cook', 'Cook in the kitchen'], ['sleep', 'Sleep in your bed'],
  ['sell', 'Sell something at the shop'], ['upgrade', 'Buy an upgrade at the shop'], ['draw', 'Paint something on the easel'], ['gift', 'Buy a treat at the gift shop'],
] as const;

const DAWN = 7 * 60;
const LATE = 23 * 60;
const KEY = 'ashleymc-home';

interface State {
  day: number; minute: number; coins: number; can: number;
  bag: Partial<Record<ItemId, number>>; held: ItemId;
  plots: Record<string, Plot>;
  picked: string[]; owned: string[]; done: string[]; lit: string[];
  dress: number; dressed: boolean; vase: boolean;
  levels: Partial<Record<UpgradeId, number>>; on: string[]; stickers: string[]; prints: string[]; print: number;
  seen: string[]; secrets: string[]; tally: Record<string, number>; drawings: Drawing[]; sketch: string;
}

const fresh = (): State => ({
  day: 1, minute: DAWN, coins: 15, can: 0,
  bag: { hoe: 1, can: 1, 'carrot-seed': 5, 'strawberry-seed': 3, 'tulip-seed': 3 }, held: 'hoe',
  plots: {}, picked: [], owned: [], done: [], lit: ['fire'], dress: 0, dressed: false, vase: false,
  levels: {}, on: [], stickers: [], prints: [], print: 0, seen: [], secrets: [], tally: {}, drawings: [], sketch: '',
});

function read(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    const base = fresh();
    if (!saved || typeof saved.day !== 'number' || !saved.bag || !saved.plots) return base;
    const on = saved.on ?? (saved.owned?.includes('bow') ? ['bow'] : []);
    return { ...base, ...saved, on };
  } catch { return fresh(); }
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
  private unsaved = 0;
  shared: Shared | null = null;

  constructor(private keep = true) {}

  private touch() { this.changed(); this.save(); }
  save() {
    this.unsaved = 0;
    if (!this.keep) return;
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

  get drawings() { return (this.shared ?? this.s).drawings; }
  hangUp(ink: string) {
    this.finish('draw');
    if (this.shared) { this.shared.hang(ink); return; }
    this.s.sketch = '';
    this.s.drawings = [{ id: String(Date.now()), ink }, ...this.s.drawings].slice(0, DRAW.keep);
    this.touch();
  }

  get plots() { return this.shared?.plots ?? this.s.plots; }

  finish(goal: string) { if (!this.s.done.includes(goal)) { this.s.done.push(goal); this.touch(); } }
  get goal() { return GOALS.find(([id]) => !this.s.done.includes(id))?.[1]; }

  get night() { return Math.max(0, Math.min(1, (this.s.minute - 18 * 60) / 120)); }
  get dusk() { return Math.max(0, 1 - Math.abs(this.s.minute - 18.5 * 60) / 100); }
  get clock() {
    const at = Math.floor(this.s.minute / 10) * 10;
    const h = Math.floor(at / 60);
    return `${h % 12 || 12}:${String(at % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
  }

  tickShared() {
    if (!this.shared) return;
    const { plots, aged } = this.shared;
    const now = performance.now();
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
    let grew = false;
    for (const [at, plot] of Object.entries(this.s.plots)) {
      if (!plot.wet) continue;
      const next = age(plot, dt)!;
      this.s.plots[at] = next;
      if (!next.wet) grew = true;
    }
    this.unsaved += dt;
    if (before !== this.clock || grew) this.changed();
    if (grew || this.unsaved > 10) this.save();
  }

  sleep() {
    for (const [at, plot] of Object.entries(this.s.plots)) if (plot.wet) this.s.plots[at] = grow(plot);
    this.s.day++;
    this.s.minute = DAWN;
    this.s.picked = [];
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
    if (this.shared && !this.shared.ready()) return null;
    const plot = this.plots[at];
    if (!plot) return { kind: 'dig', label: 'Dig' };
    if (!plot.crop) return this.seed ? { kind: 'plant', label: `Plant ${ITEMS[this.seed].name.toLowerCase()}` } : null;
    if (plot.stage >= RIPE) return { kind: 'pick', label: `Pick ${ITEMS[plot.crop].name.toLowerCase()}` };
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
    if (kind === 'pick') this.give(crop!, Math.random() < this.level('lucky') * 0.1 ? 2 : 1);
    // Other people may have done the earlier steps in the shared garden.
    for (const step of ['dig', 'plant', 'water', 'pick']) {
      if (step === 'water' && kind === 'pick') this.finish('fill');
      this.finish(step);
      if (step === kind) break;
    }
    this.touch();
    this.shared?.send(at, kind, crop, this.boost);
    return kind === 'pick' ? crop : undefined;
  }

  undo(kind: Chore, crop?: CropId) {
    if (kind === 'plant') this.give(`${crop!}-seed`);
    if (kind === 'pick') this.take(crop!);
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

  level(id: UpgradeId) { return this.s.levels[id] ?? 0; }
  get canSize() { return 12 + this.level('can') * 8; }
  get boost(): Boost { return { pace: Math.min(TOP_PACE, 1.15 ** this.level('pace')), auto: this.level('auto') > 0 }; }
  upgradePrice(id: UpgradeId) { const { price, rate } = UPGRADES.find((u) => u.id === id)!; return Math.round(price * rate ** this.level(id)); }
  upgrade(id: UpgradeId) {
    if (this.level(id) >= UPGRADES.find((u) => u.id === id)!.top || !this.pay(this.upgradePrice(id))) return false;
    this.s.levels[id] = this.level(id) + 1;
    this.finish('upgrade');
    this.touch();
    return true;
  }
  worth(id: ItemId) { return Math.floor((ITEMS[id].sell ?? 0) * 1.3 ** this.level('value')); }
  earn(coins: number) { this.s.coins += coins; this.touch(); }
  private pay(price: number) {
    if (this.s.coins < price) return false;
    this.s.coins -= price;
    this.touch();
    return true;
  }

  has(gift: string) { return this.s.owned.includes(gift); }
  on(gift: string) { return this.s.on.includes(gift); }
  buyGift(id: string) {
    const gift = giftById.get(id);
    if (!gift?.price || this.has(id) || !this.pay(gift.price)) return false;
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
  buyPrint(id: string) { if (this.s.prints.includes(id) || !this.pay(PRINT_PRICE)) return false; this.s.prints.push(id); this.finish('gift'); this.s.print = this.s.prints.length - 1; this.touch(); return true; }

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
  look(piece: string, all: string[]) {
    if (this.s.seen.includes(piece)) return 0;
    this.s.seen.push(piece);
    this.earn(10);
    if (all.every((id) => this.s.seen.includes(id))) this.secret('paintings');
    return 10;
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
    this.earn(this.worth(id) * n);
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
