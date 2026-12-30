import { DurableObject } from 'cloudflare:workers';
import { DRAW, type Drawing } from '../../src/museum/wire';

const WAITING = 60;
const TRIES = 10;
const LOCKED = 15 * 60_000;

interface State { hung: Drawing[]; waiting: Drawing[]; check: boolean }

export class Wall extends DurableObject<Env> {
  private state: State = { hung: [], waiting: [], check: false };
  private houses = new Set<string>();
  private opened: Record<string, number> = {};
  private last = 0;
  private tries: Record<string, { n: number; until: number }> = {};

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.state = (await ctx.storage.get<State>('wall')) ?? this.state;
      this.houses = new Set(await ctx.storage.get<string[]>('houses'));
      this.tries = (await ctx.storage.get<typeof this.tries>('tries')) ?? {};
    });
  }

  async open(house: string) {
    this.opened[house] = (this.opened[house] ?? 0) + 1;
    if (!this.houses.has(house)) { this.houses.add(house); await this.ctx.storage.put('houses', [...this.houses]); }
    return this.state.hung;
  }
  everything() { return this.state; }

  async hang(ink: string): Promise<'hung' | 'waiting' | 'soon'> {
    if (Date.now() - this.last < 1500) return 'soon';
    this.last = Date.now();
    const drawing = { id: crypto.randomUUID().slice(0, 8), ink };
    if (this.state.check) {
      this.state.waiting = [drawing, ...this.state.waiting].slice(0, WAITING);
      await this.save();
      return 'waiting';
    }
    this.state.hung = [drawing, ...this.state.hung].slice(0, DRAW.keep);
    await this.share();
    return 'hung';
  }

  async allow(id: string) {
    const drawing = this.state.waiting.find((d) => d.id === id);
    if (drawing) this.state.hung = [drawing, ...this.state.hung].slice(0, DRAW.keep);
    await this.remove(id, true);
  }
  async remove(id: string, waitingOnly = false) {
    this.state.waiting = this.state.waiting.filter((d) => d.id !== id);
    if (!waitingOnly) this.state.hung = this.state.hung.filter((d) => d.id !== id);
    await this.share();
  }
  async setCheck(check: boolean) { this.state.check = check; await this.save(); }

  async attempt(address: string) {
    const now = Date.now();
    this.tries = Object.fromEntries(Object.entries(this.tries).filter(([, past]) => past.until > now));
    const n = this.tries[address]?.n ?? 0;
    if (n >= TRIES) return false;
    this.tries[address] = { n: n + 1, until: now + LOCKED };
    await this.ctx.storage.put('tries', this.tries);
    return true;
  }
  async passed(address: string) { delete this.tries[address]; await this.ctx.storage.put('tries', this.tries); }

  private save() { return this.ctx.storage.put('wall', this.state); }
  private async share() {
    await this.save();
    const { size } = this.houses;
    await Promise.allSettled([...this.houses].map(async (house) => {
      const before = this.opened[house];
      const lived = await this.env.HOUSE.getByName(house).redraw(this.state.hung);
      if (!lived && this.opened[house] === before) this.houses.delete(house);
    }));
    if (this.houses.size < size) await this.ctx.storage.put('houses', [...this.houses]);
  }
}
