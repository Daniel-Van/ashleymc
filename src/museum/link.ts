import type { Chore, CropId, Plot } from './garden';
import { LOOK_COUNT, PING, type Down, type Emote, type Stance, type Style, type Up, type Visitor } from './wire';

const KEY = 'ashleymc-look';
const ARTIST = 'ashleymc-key';
const GIVE_UP = 6000;
const HIDDEN = 30_000;

export interface Company {
  arrive(visitors: Visitor[], plots: Record<string, Plot>, lit: string[]): void;
  join(visitor: Visitor): void;
  leave(id: string): void;
  move(id: string, at: Stance): void;
  style(id: string, style: Style): void;
  emote(id: string, what: Emote): void;
  lamp(id: string, on: boolean): void;
  tend(news: Extract<Down, { t: 'tend' }>, mine: boolean): void;
  alone(): void;
}

function artistKey() {
  const page = new URL(location.href);
  const given = page.searchParams.get('key');
  try {
    if (given) localStorage.setItem(ARTIST, given);
    if (given) { page.searchParams.delete('key'); history.replaceState(null, '', page); }
    return localStorage.getItem(ARTIST) ?? '';
  } catch { return given ?? ''; }
}

export function myLook() {
  if (artistKey()) return 0;
  let look = 0;
  try { look = Number(localStorage.getItem(KEY)); } catch { /* private browsing */ }
  if (Number.isInteger(look) && look > 0 && look < LOOK_COUNT) return look;
  look = 1 + Math.floor(Math.random() * (LOOK_COUNT - 1));
  try { localStorage.setItem(KEY, String(look)); } catch { /* private browsing */ }
  return look;
}

export class Link {
  private socket: WebSocket | null = null;
  private id = '';
  private tries = 0;
  private heard = 0;
  private retry = 0;
  private lost = 0;
  private asleep = 0;
  private me: { style: Style; at: Stance } | null = null;
  private said = '';
  private saidAt = 0;

  constructor(private url: string, private company: Company) {
    setInterval(() => this.beat(), PING * 1000);
    document.addEventListener('visibilitychange', () => {
      clearTimeout(this.asleep);
      if (document.hidden) this.asleep = window.setTimeout(() => this.hangUp(), HIDDEN);
      else if (!this.socket && this.me) this.connect();
    });
    addEventListener('pagehide', () => this.hangUp());
    addEventListener('pageshow', (e) => e.persisted && this.connect());
    addEventListener('online', () => this.connect());
  }

  get open() { return this.socket?.readyState === WebSocket.OPEN && Boolean(this.id); }

  begin(style: Style, at: Stance) { this.me = { style, at }; this.connect(); }

  private connect() {
    if (this.socket || !this.me) return;
    clearTimeout(this.retry);
    const url = new URL(this.url);
    url.searchParams.set('me', JSON.stringify(this.me));
    if (artistKey()) url.searchParams.set('key', artistKey());
    const socket = new WebSocket(url);
    this.socket = socket;
    this.heard = performance.now();
    socket.onmessage = ({ data }) => {
      if (socket !== this.socket) return;
      this.heard = performance.now();
      if (data !== 'pong') this.read(JSON.parse(data));
    };
    socket.onclose = () => { if (socket === this.socket) this.dropped(); };
  }

  private dropped() {
    const was = this.id;
    this.socket = null;
    this.id = '';
    if (was) this.lost = window.setTimeout(() => this.company.alone(), GIVE_UP);
    if (document.hidden) return;
    this.retry = window.setTimeout(() => this.connect(), Math.min(60_000, 1000 * 2 ** this.tries++) * (0.7 + Math.random() * 0.6));
  }

  private hangUp() {
    const { socket } = this;
    if (!socket) return;
    clearTimeout(this.retry);
    this.socket = null;
    this.id = '';
    socket.close();
    clearTimeout(this.lost);
    this.company.alone();
  }

  private beat() {
    if (!this.socket) return;
    if (performance.now() - this.heard > PING * 2500) { const { socket } = this; this.dropped(); return socket?.close(); }
    if (this.open) this.socket.send('ping');
  }

  private read(news: Down) {
    const { company } = this;
    switch (news.t) {
      case 'hello':
        clearTimeout(this.lost);
        this.tries = 0;
        this.id = news.id;
        this.said = '';
        return company.arrive(news.visitors, news.plots, news.lit);
      case 'join': return company.join(news.visitor);
      case 'leave': return company.leave(news.id);
      case 'move': return news.all.forEach(([id, at]) => id !== this.id && company.move(id, at));
      case 'style': return company.style(news.id, news.style);
      case 'emote': return company.emote(news.id, news.what);
      case 'lamp': return company.lamp(news.id, news.on);
      case 'tend': return company.tend(news, news.by === this.id);
    }
  }

  private send(message: Up) { if (this.open) this.socket!.send(JSON.stringify(message)); }

  stand(at: Stance) {
    if (!this.me) return;
    this.me.at = at;
    const now = performance.now();
    if (!this.open || now - this.saidAt < 120) return;
    const words = JSON.stringify(at);
    if (words === this.said) return;
    this.said = words;
    this.saidAt = now;
    this.send({ t: 'move', at });
  }
  dress(style: Style) {
    if (!this.me || JSON.stringify(style) === JSON.stringify(this.me.style)) return;
    this.me.style = style;
    this.send({ t: 'style', style });
  }
  emote(what: Emote) { this.send({ t: 'emote', what }); }
  lamp(id: string, on: boolean) { this.send({ t: 'lamp', id, on }); }
  tend(cell: string, chore: Chore, crop?: CropId) { this.send({ t: 'tend', cell, chore, crop }); }
}
