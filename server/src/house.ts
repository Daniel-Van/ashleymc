import { DurableObject } from 'cloudflare:workers';
import { CROPS, TOP_PACE, age, inSoil, tend, type Boost, type Chore, type CropId, type Plot } from '../../src/museum/garden';
import { STICKERS, giftById } from '../../src/museum/gifts';
import { SEATS } from './lobby';
import { DRESS_COUNT, PING, PLACES, isDrawing, type Down, type Drawing, type Stance, type Style, type Up, type Visitor } from '../../src/museum/wire';

const STALE = PING * 3000;
const FLUSH = 100;
const DIRS = ['up', 'down', 'left', 'right'];
const CHORES = ['dig', 'plant', 'water', 'pick'];
const EMOTES = ['hi', 'heart', ...STICKERS.map(({ id }) => id)];
const BETWEEN_DRAWINGS = 45_000;
const LAMP = /^[a-z0-9-]{1,20}$/;

interface Stored { plot: Plot; since: number }
interface Saved { visitor: Visitor; joined: number }

const whole = (v: unknown, most: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < most ? v : 0);
const spot = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(-100, Math.min(9999, v)) * 10) / 10 : 0);

function readStance(raw: Stance): Stance {
  return {
    place: PLACES.includes(raw?.place) ? raw.place : 'garden',
    x: spot(raw?.x), y: spot(raw?.y), z: spot(raw?.z),
    dir: DIRS.includes(raw?.dir) ? raw.dir : 'down',
    walking: raw?.walking === true, cut: whole(raw?.cut, 43), asleep: raw?.asleep === true, flying: raw?.flying === true,
  };
}
const readStyle = (raw: Style): Style => ({ dress: whole(raw?.dress, DRESS_COUNT), wear: Array.isArray(raw?.wear) ? [...new Set(raw.wear)].filter((id) => giftById.has(id)).slice(0, 12) : [] });
const readBoost = (raw: Boost | undefined): Boost => ({ pace: typeof raw?.pace === 'number' && raw.pace >= 1 ? Math.min(TOP_PACE, raw.pace) : 1, auto: raw?.auto === true });

export class House extends DurableObject<Env> {
  private guests = new Map<WebSocket, Saved>();
  private moved = new Set<WebSocket>();
  private budget = new Map<WebSocket, { left: number; at: number }>();
  private plots: Record<string, Stored> = {};
  private lit: string[] = ['fire'];
  private flushing = false;
  private drawings: Drawing[] | null = null;
  private entering = 0;
  private drew = new WeakMap<WebSocket, number>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    for (const socket of ctx.getWebSockets()) {
      const saved = socket.deserializeAttachment() as Saved | null;
      if (saved) this.guests.set(socket, saved);
    }
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      this.plots = (await ctx.storage.get<Record<string, Stored>>('plots')) ?? {};
      this.lit = (await ctx.storage.get<string[]>('lit')) ?? ['fire'];
    });
  }

  async fetch(request: Request) {
    this.sweep();
    if (this.guests.size >= SEATS) return new Response('Full', { status: 503 });
    if (!this.drawings) {
      this.entering++;
      try {
        const hung = await this.env.WALL.getByName('wall').open(this.ctx.id.name!);
        this.drawings ??= hung;
      } finally { this.entering--; }
    }
    const { drawings } = this;
    if (this.guests.size >= SEATS) return new Response('Full', { status: 503 });
    const params = new URL(request.url).searchParams;
    let style = {} as Style;
    let at = {} as Stance;
    try { ({ style, at } = JSON.parse(params.get('me') ?? '{}')); } catch { /* defaults */ }
    const visitor: Visitor = { id: crypto.randomUUID().slice(0, 8), ...readStance(at), ...readStyle(style) };

    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    this.guests.set(server, { visitor, joined: Date.now() });
    this.remember(server);
    this.settle();
    this.send(server, {
      t: 'hello', id: visitor.id, lit: this.lit, drawings,
      visitors: [...this.guests.values()].map((g) => g.visitor).filter((v) => v.id !== visitor.id),
      plots: Object.fromEntries(Object.entries(this.plots).map(([cell, { plot }]) => [cell, plot])),
    });
    this.shout({ t: 'join', visitor }, server);
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + STALE);
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer) {
    const guest = this.guests.get(socket);
    if (!guest || typeof raw !== 'string' || raw.length > 1000 || !this.afford(socket)) return;
    let message: Up;
    try { message = JSON.parse(raw); } catch { return; }
    const { visitor } = guest;
    const { id } = visitor;
    switch (message?.t) {
      case 'move':
        Object.assign(visitor, readStance(message.at));
        this.moved.add(socket);
        if (!this.flushing) { this.flushing = true; setTimeout(() => this.flush(), FLUSH); }
        break;
      case 'style':
        Object.assign(visitor, readStyle(message.style));
        this.remember(socket);
        this.shout({ t: 'style', id, style: readStyle(message.style) }, socket);
        break;
      case 'emote':
        this.shout({ t: 'emote', id, what: EMOTES.includes(message.what) ? message.what : 'hi' }, socket);
        break;
      case 'lamp': {
        if (typeof message.id !== 'string' || !LAMP.test(message.id)) return;
        const rest = this.lit.filter((l) => l !== message.id);
        this.lit = message.on === true ? [...rest, message.id].slice(-30) : rest;
        this.ctx.storage.put('lit', this.lit);
        this.shout({ t: 'lamp', id: message.id, on: message.on === true }, socket);
        break;
      }
      case 'draw': return this.draw(socket, message.ink);
      case 'tend': this.tend(socket, id, message.cell, message.chore, message.crop, readBoost(message.boost));
    }
  }

  private tend(socket: WebSocket, by: string, cell: string, chore: Chore, wanted: CropId | undefined, boost: Boost) {
    if (typeof cell !== 'string' || !/^\d{1,2},\d{1,2}$/.test(cell) || !CHORES.includes(chore)) return;
    const [cx, cy] = cell.split(',').map(Number);
    if (!inSoil(cx, cy) || cell !== `${cx},${cy}`) return;
    const crop = CROPS.find((c) => c === wanted);
    this.settle();
    const before = this.plots[cell]?.plot;
    const plot = tend(before, chore, crop, boost);
    if (!plot) return this.send(socket, { t: 'tend', by, ok: false, cell, chore, crop, plot: before ?? null });
    this.plots[cell] = { plot, since: Date.now() };
    this.ctx.storage.put('plots', this.plots);
    this.shout({ t: 'tend', by, ok: true, cell, chore, crop, plot });
  }

  private async draw(socket: WebSocket, ink: unknown) {
    if (!isDrawing(ink)) return;
    const now = Date.now();
    if (now - (this.drew.get(socket) ?? 0) < BETWEEN_DRAWINGS) return this.send(socket, { t: 'drew', how: 'soon' });
    this.drew.set(socket, now);
    const how = await this.env.WALL.getByName('wall').hang(ink);
    if (how === 'soon') this.drew.delete(socket);
    this.send(socket, { t: 'drew', how });
  }

  redraw(all: Drawing[]) {
    this.drawings = this.guests.size || this.entering ? all : null;
    if (!this.drawings) return false;
    this.shout({ t: 'drawings', all });
    return true;
  }

  private settle() {
    const now = Date.now();
    for (const [cell, { plot, since }] of Object.entries(this.plots)) {
      const next = age(plot, (now - since) / 1000);
      if (next) this.plots[cell] = { plot: next, since: now };
      else delete this.plots[cell];
    }
  }

  private flush() {
    this.flushing = false;
    const all: [string, Stance][] = [];
    for (const socket of this.moved) {
      const guest = this.guests.get(socket);
      if (!guest) continue;
      this.remember(socket);
      all.push([guest.visitor.id, readStance(guest.visitor)]);
    }
    this.moved.clear();
    if (all.length) this.shout({ t: 'move', all });
  }

  private afford(socket: WebSocket) {
    const now = Date.now();
    const purse = this.budget.get(socket) ?? { left: 120, at: now };
    purse.left = Math.min(120, purse.left + ((now - purse.at) / 1000) * 45) - 1;
    purse.at = now;
    this.budget.set(socket, purse);
    if (purse.left < -200) this.drop(socket);
    return purse.left > 0;
  }

  private remember(socket: WebSocket) { socket.serializeAttachment(this.guests.get(socket)); }
  private send(socket: WebSocket, message: Down) { try { socket.send(JSON.stringify(message)); } catch { this.drop(socket); } }
  private shout(message: Down, except?: WebSocket) { for (const socket of [...this.guests.keys()]) if (socket !== except) this.send(socket, message); }

  private drop(socket: WebSocket) {
    const guest = this.guests.get(socket);
    if (!guest) return;
    this.guests.delete(socket);
    this.budget.delete(socket);
    this.moved.delete(socket);
    try { socket.close(1000); } catch { /* already gone */ }
    this.shout({ t: 'leave', id: guest.visitor.id });
  }

  private sweep() {
    for (const [socket, { joined }] of [...this.guests]) {
      const heard = this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? joined;
      if (Date.now() - heard > STALE) this.drop(socket);
    }
  }

  async alarm() {
    this.sweep();
    if (this.guests.size) await this.ctx.storage.setAlarm(Date.now() + STALE);
  }

  webSocketClose(socket: WebSocket) { this.drop(socket); }
  webSocketError(socket: WebSocket) { this.drop(socket); }
}
