import { DurableObject } from 'cloudflare:workers';
import { DRAW, type Drawing } from '../../src/museum/wire';
import { houses } from './index';

const WAITING = 60;
const TRIES = 10;
const LOCKED = 15 * 60_000;

interface State { hung: Drawing[]; waiting: Drawing[]; check: boolean }

export class Wall extends DurableObject<Env> {
  private state: State = { hung: [], waiting: [], check: false };
  private last = 0;
  private wrong = new Map<string, { n: number; until: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => { this.state = (await ctx.storage.get<State>('wall')) ?? this.state; });
  }

  hung() { return this.state.hung; }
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

  mayTry(address: string) {
    const past = this.wrong.get(address);
    if (past && past.until < Date.now()) this.wrong.delete(address);
    return (this.wrong.get(address)?.n ?? 0) < TRIES;
  }
  missed(address: string) { this.wrong.set(address, { n: (this.wrong.get(address)?.n ?? 0) + 1, until: Date.now() + LOCKED }); }

  private save() { return this.ctx.storage.put('wall', this.state); }
  private async share() {
    await this.save();
    await Promise.allSettled(houses(this.env).map((house) => house.redraw(this.state.hung)));
  }
}
