import { DurableObject } from 'cloudflare:workers';
import { CROPS, age, inSoil, tend, type Chore, type CropId, type Plot } from '../../src/museum/garden';
import { DRESS_COUNT, LOOK_COUNT, PING, type Down, type Stance, type Style, type Up, type Visitor } from '../../src/museum/wire';

const ROOM = 40;
const PER_ADDRESS = 10;
const STALE = PING * 3000;
const FLUSH = 100;
const DIRS = ['up', 'down', 'left', 'right'];
const CHORES = ['dig', 'plant', 'water', 'pick'];
const LAMP = /^[a-z0-9-]{1,20}$/;

interface Stored { plot: Plot; since: number }
interface Saved { visitor: Visitor; joined: number; artist: boolean }

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/house') return new Response('Not found', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    if (!env.ORIGINS.split(' ').includes(request.headers.get('Origin') ?? '')) return new Response('Not allowed', { status: 403 });
    return env.HOUSE.getByName('ashley').fetch(request);
  },
} satisfies ExportedHandler<Env>;

const whole = (v: unknown, most: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < most ? v : 0);
const spot = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(-100, Math.min(9999, v)) * 10) / 10 : 0);

function readStance(raw: Stance): Stance {
  return {
    place: raw?.place === 'inside' ? 'inside' : 'garden',
    x: spot(raw?.x), y: spot(raw?.y), z: spot(raw?.z),
    dir: DIRS.includes(raw?.dir) ? raw.dir : 'down',
    walking: raw?.walking === true, cut: whole(raw?.cut, 43), asleep: raw?.asleep === true,
  };
}
const readStyle = (raw: Style, artist: boolean): Style => ({ look: artist ? 0 : whole(raw?.look, LOOK_COUNT) || 1, dress: whole(raw?.dress, DRESS_COUNT), bow: raw?.bow === true });

export class House extends DurableObject<Env> {
  private guests = new Map<WebSocket, Saved>();
  private moved = new Set<WebSocket>();
  private budget = new Map<WebSocket, { left: number; at: number }>();
  private plots: Record<string, Stored> = {};
  private lit: string[] = ['fire'];
  private flushing = false;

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
    const address = request.headers.get('CF-Connecting-IP') ?? 'local';
    if (this.guests.size >= ROOM || this.ctx.getWebSockets(address).length >= PER_ADDRESS) return new Response('Full', { status: 503 });
    const params = new URL(request.url).searchParams;
    let style = {} as Style;
    let at = {} as Stance;
    const artist = Boolean(this.env.ARTIST_KEY) && params.get('key') === this.env.ARTIST_KEY;
    try { ({ style, at } = JSON.parse(params.get('me') ?? '{}')); } catch { /* defaults */ }
    const visitor: Visitor = { id: crypto.randomUUID().slice(0, 8), ...readStance(at), ...readStyle(style, artist) };

    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [address]);
    this.guests.set(server, { visitor, artist, joined: Date.now() });
    this.remember(server);
    this.settle();
    this.send(server, {
      t: 'hello', id: visitor.id, lit: this.lit,
      visitors: [...this.guests.values()].map((g) => g.visitor).filter((v) => v.id !== visitor.id),
      plots: Object.fromEntries(Object.entries(this.plots).map(([cell, { plot }]) => [cell, plot])),
    });
    this.shout({ t: 'join', visitor }, server);
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + STALE);
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer) {
    const guest = this.guests.get(socket);
    if (!guest || typeof raw !== 'string' || raw.length > 400 || !this.afford(socket)) return;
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
        Object.assign(visitor, readStyle(message.style, guest.artist));
        this.remember(socket);
        this.shout({ t: 'style', id, style: readStyle(message.style, guest.artist) }, socket);
        break;
      case 'emote':
        this.shout({ t: 'emote', id, what: message.what === 'heart' ? 'heart' : 'hi' }, socket);
        break;
      case 'lamp': {
        if (typeof message.id !== 'string' || !LAMP.test(message.id)) return;
        const rest = this.lit.filter((l) => l !== message.id);
        this.lit = message.on === true ? [...rest, message.id].slice(-30) : rest;
        this.ctx.storage.put('lit', this.lit);
        this.shout({ t: 'lamp', id: message.id, on: message.on === true }, socket);
        break;
      }
      case 'tend': this.tend(socket, id, message.cell, message.chore, message.crop);
    }
  }

  private tend(socket: WebSocket, by: string, cell: string, chore: Chore, wanted?: CropId) {
    if (typeof cell !== 'string' || !/^\d{1,2},\d{1,2}$/.test(cell) || !CHORES.includes(chore)) return;
    const [cx, cy] = cell.split(',').map(Number);
    if (!inSoil(cx, cy) || cell !== `${cx},${cy}`) return;
    const crop = CROPS.find((c) => c === wanted);
    this.settle();
    const before = this.plots[cell]?.plot;
    const plot = tend(before, chore, crop);
    if (!plot) return this.send(socket, { t: 'tend', by, ok: false, cell, chore, crop, plot: before ?? null });
    this.plots[cell] = { plot, since: Date.now() };
    this.ctx.storage.put('plots', this.plots);
    this.shout({ t: 'tend', by, ok: true, cell, chore, crop, plot });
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
    const purse = this.budget.get(socket) ?? { left: 40, at: now };
    purse.left = Math.min(40, purse.left + ((now - purse.at) / 1000) * 20) - 1;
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
