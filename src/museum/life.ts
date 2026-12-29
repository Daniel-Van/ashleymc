export type ItemId =
  | 'hoe' | 'can'
  | 'strawberry-seed' | 'carrot-seed' | 'tomato-seed' | 'pumpkin-seed' | 'tulip-seed'
  | 'strawberry' | 'carrot' | 'tomato' | 'pumpkin' | 'tulip' | 'apple' | 'egg' | 'milk'
  | 'cake' | 'soup' | 'eggs' | 'pie' | 'crumble';
export type CropId = 'strawberry' | 'carrot' | 'tomato' | 'pumpkin' | 'tulip';

export const ITEMS: Record<ItemId, { name: string; kind: 'tool' | 'seed' | 'good' | 'food'; sell?: number; buy?: number }> = {
  hoe: { name: 'Hoe', kind: 'tool' },
  can: { name: 'Watering can', kind: 'tool' },
  'carrot-seed': { name: 'Carrot seeds', kind: 'seed', buy: 2 },
  'tulip-seed': { name: 'Tulip bulbs', kind: 'seed', buy: 3 },
  'tomato-seed': { name: 'Tomato seeds', kind: 'seed', buy: 5 },
  'strawberry-seed': { name: 'Strawberry seeds', kind: 'seed', buy: 7 },
  'pumpkin-seed': { name: 'Pumpkin seeds', kind: 'seed', buy: 9 },
  strawberry: { name: 'Strawberry', kind: 'good', sell: 6 },
  carrot: { name: 'Carrot', kind: 'good', sell: 5 },
  tomato: { name: 'Tomato', kind: 'good', sell: 5 },
  pumpkin: { name: 'Pumpkin', kind: 'good', sell: 20 },
  tulip: { name: 'Tulip', kind: 'good', sell: 7 },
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
  { id: 'bow', name: 'Bow for the frog', price: 40 },
  { id: 'lights', name: 'Fairy lights', price: 80 },
];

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
] as const;

export const RIPE = 3;
export const CAN = 12;
const STAGE = 16;
const DAWN = 7 * 60;
const LATE = 23 * 60;
const REGROWS: CropId[] = ['strawberry', 'tomato'];
const KEY = 'ashleymc-home';

export interface Plot { crop?: CropId; stage: number; left: number; wet: boolean }
interface State {
  day: number; minute: number; coins: number; can: number;
  bag: Partial<Record<ItemId, number>>; held: ItemId;
  plots: Record<string, Plot>;
  picked: string[]; owned: string[]; done: string[]; lit: string[];
  dress: number; vase: boolean;
}

const fresh = (): State => ({
  day: 1, minute: DAWN, coins: 15, can: 0,
  bag: { hoe: 1, can: 1, 'carrot-seed': 5, 'strawberry-seed': 3, 'tulip-seed': 3 }, held: 'hoe',
  plots: {}, picked: [], owned: [], done: [], lit: ['fire'], dress: 0, vase: false,
});

function read(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    const base = fresh();
    if (!saved || typeof saved.day !== 'number' || !saved.bag || !saved.plots) return base;
    return { ...base, ...saved };
  } catch { return fresh(); }
}

export class Life {
  s = read();
  changed: () => void = () => {};
  private unsaved = 0;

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

  finish(goal: string) { if (!this.s.done.includes(goal)) { this.s.done.push(goal); this.touch(); } }
  get goal() { return GOALS.find(([id]) => !this.s.done.includes(id))?.[1]; }

  get night() { return Math.max(0, Math.min(1, (this.s.minute - 18 * 60) / 120)); }
  get dusk() { return Math.max(0, 1 - Math.abs(this.s.minute - 18.5 * 60) / 100); }
  get clock() {
    const at = Math.floor(this.s.minute / 10) * 10;
    const h = Math.floor(at / 60);
    return `${h % 12 || 12}:${String(at % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
  }

  tick(dt: number) {
    const before = this.clock;
    this.s.minute = Math.min(LATE, this.s.minute + dt * 2);
    let grew = false;
    for (const plot of Object.values(this.s.plots)) {
      if (!plot.crop || !plot.wet || plot.stage >= RIPE) continue;
      plot.left -= dt;
      if (plot.left <= 0) { this.grow(plot); grew = true; }
    }
    this.unsaved += dt;
    if (before !== this.clock || grew) this.changed();
    if (grew || this.unsaved > 10) this.save();
  }

  private grow(plot: Plot) {
    plot.stage = Math.min(RIPE, plot.stage + 1);
    plot.left = STAGE;
    plot.wet = false;
  }

  sleep() {
    for (const plot of Object.values(this.s.plots)) if (plot.crop && plot.wet) this.grow(plot);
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

  job(at: string): { kind: 'dig' | 'plant' | 'water' | 'dry' | 'pick'; label: string } | null {
    const plot = this.s.plots[at];
    if (!plot) return { kind: 'dig', label: 'Dig' };
    if (!plot.crop) return this.seed ? { kind: 'plant', label: `Plant ${ITEMS[this.seed].name.toLowerCase()}` } : null;
    if (plot.stage >= RIPE) return { kind: 'pick', label: `Pick ${ITEMS[plot.crop].name.toLowerCase()}` };
    if (plot.wet) return null;
    return this.s.can ? { kind: 'water', label: 'Water' } : { kind: 'dry', label: 'Can is empty' };
  }

  work(at: string): CropId | undefined {
    const job = this.job(at);
    const plot = this.s.plots[at];
    if (!job || job.kind === 'dry') return;
    if (job.kind === 'dig') { this.s.plots[at] = { stage: 0, left: STAGE, wet: false }; this.s.held = 'hoe'; this.finish('dig'); }
    if (job.kind === 'plant') {
      const seed = this.seed!;
      this.s.held = seed;
      plot.crop = seed.replace('-seed', '') as CropId;
      plot.stage = 0; plot.left = STAGE; plot.wet = false;
      this.take(seed);
      this.finish('plant');
    }
    if (job.kind === 'water') { plot.wet = true; this.s.can--; this.s.held = 'can'; this.finish('water'); }
    if (job.kind === 'pick') {
      const crop = plot.crop!;
      this.give(crop);
      if (REGROWS.includes(crop)) { plot.stage = RIPE - 1; plot.left = STAGE; plot.wet = false; }
      else this.s.plots[at] = { stage: 0, left: STAGE, wet: false };
      this.finish('pick');
      this.touch();
      return crop;
    }
    this.touch();
  }

  fill() { this.s.can = CAN; this.s.held = 'can'; this.finish('fill'); this.touch(); }

  canCook(needs: Partial<Record<ItemId, number>>) { return Object.entries(needs).every(([id, n]) => this.count(id as ItemId) >= n!); }
  cook(makes: ItemId) {
    const recipe = RECIPES.find((r) => r.makes === makes)!;
    if (!this.canCook(recipe.needs)) return false;
    for (const [id, n] of Object.entries(recipe.needs)) this.take(id as ItemId, n);
    this.give(makes);
    this.finish('cook');
    return true;
  }

  buy(id: ItemId) {
    const price = ITEMS[id].buy;
    if (!price || this.s.coins < price) return false;
    this.s.coins -= price;
    this.give(id);
    return true;
  }
  sell(id: ItemId) {
    const price = ITEMS[id].sell;
    if (!price || !this.take(id)) return false;
    this.s.coins += price;
    this.touch();
    return true;
  }
  buyExtra(id: string) {
    const extra = EXTRAS.find((e) => e.id === id)!;
    if (this.s.owned.includes(id) || this.s.coins < extra.price) return false;
    this.s.coins -= extra.price;
    this.s.owned.push(id);
    this.touch();
    return true;
  }

  flip(lamp: string) {
    const lit = this.s.lit.includes(lamp);
    this.s.lit = lit ? this.s.lit.filter((l) => l !== lamp) : [...this.s.lit, lamp];
    this.touch();
    return !lit;
  }
  lit(lamp: string) { return this.s.lit.includes(lamp); }
  wear(i: number) { this.s.dress = i; this.touch(); }
  setVase() { if (this.take('tulip')) { this.s.vase = true; this.touch(); return true; } return false; }
}
