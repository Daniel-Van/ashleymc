import type { Life } from './life';

export const TIERS = ['Paper', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Holo', 'Divine', 'Signed', 'Eclipse'] as const;
export const ODDS = ['3 in 10', '1 in 4', '1 in 6', '1 in 10', '1 in 15', '1 in 20', '1 in 30', '1 in 40', '1 in 100'] as const;
const CHANCE = [0, 1 / 4, 1 / 6, 1 / 10, 1 / 15, 1 / 20, 1 / 30, 1 / 40, 1 / 100];
export const ECLIPSE = 8;
export const SURE = 60;
export const FUSE_CHANCE = 1 / 5;
const PER_DAY = 4;

export const roll = () => { let k = Math.random(); for (let t = ECLIPSE; t > 0; t--) if ((k -= CHANCE[t]) < 0) return t; return 0; };

export interface Card { piece: string; tier: number; fresh: boolean }
export interface Deck { owned: Record<string, number>; opened: number; eclipses: string[]; free: number }
export const newDeck = (): Deck => ({ owned: {}, opened: 0, eclipses: [], free: 0 });

const any = <V>(from: V[]) => from[Math.floor(Math.random() * from.length)];
const tidy = (n: number) => { const unit = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / unit) * unit; };

export class Cards {
  constructor(private life: Life) {}

  get s() { return this.life.s.cards; }
  count(piece: string, tier: number) { return this.s.owned[`${piece}/${tier}`] ?? 0; }
  tiers(piece: string) { return TIERS.map((_, t) => t).filter((t) => this.count(piece, t)); }
  best(piece: string) { return this.tiers(piece).at(-1) ?? -1; }
  number(piece: string) { return this.s.eclipses.indexOf(piece) + 1; }
  get hung() { return this.life.pieces.filter((id) => this.best(id) >= 0).length; }

  get free() { return this.s.free !== this.life.s.day; }
  // A day of looking at every painting always buys about four crates, however rich the farm gets.
  get cost() {
    const day = this.life.pieces.reduce((sum, _, i) => sum + this.life.lookPay(i + 1), 0);
    return Math.max(100, tidy(day / PER_DAY));
  }
  get price() { return this.free ? 0 : this.cost; }
  get sure() { return this.s.eclipses.length ? 0 : Math.max(1, SURE - this.s.opened); }

  private add(piece: string, tier: number): Card {
    const fresh = !this.count(piece, tier);
    this.s.owned[`${piece}/${tier}`] = this.count(piece, tier) + 1;
    if (tier === ECLIPSE && !this.s.eclipses.includes(piece)) this.s.eclipses.push(piece);
    return { piece, tier, fresh };
  }

  open(): Card[] | null {
    const { pieces, s } = this.life;
    if (!pieces.length) return null;
    if (this.free) this.s.free = s.day;
    else if (!this.life.pay(this.cost)) return null;
    this.s.opened++;
    const tier = !this.s.eclipses.length && this.s.opened >= SURE ? ECLIPSE : roll();
    const left = pieces.filter((id) => !this.s.eclipses.includes(id));
    const cards = [this.add(any(pieces), 0), this.add(any(pieces), Math.random() < 1 / 3 ? 1 : 0), this.add(any(tier === ECLIPSE && left.length ? left : pieces), tier)];
    this.life.finish('crate');
    this.life.touch();
    return cards;
  }

  get threes() {
    return this.life.pieces.flatMap((piece) => this.tiers(piece).filter((t) => t < ECLIPSE - 1 && this.count(piece, t) > 2).map((tier) => ({ piece, tier, n: this.count(piece, tier) })))
      .sort((a, b) => b.tier - a.tier || b.n - a.n);
  }
  fuse(piece: string, tier: number): boolean | null {
    if (tier >= ECLIPSE - 1 || this.count(piece, tier) < 3) return null;
    const won = Math.random() < FUSE_CHANCE;
    this.s.owned[`${piece}/${tier}`] -= won ? 3 : 2;
    if (!this.count(piece, tier)) delete this.s.owned[`${piece}/${tier}`];
    if (won) this.add(piece, tier + 1);
    this.life.touch();
    return won;
  }
}
