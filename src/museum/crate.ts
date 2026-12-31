import { track } from '../lib/track';
import { pixelate, sheet } from './art';
import { iconUrl } from './items';
import { ECLIPSE, ODDS, TIERS, roll, type Card, type Won } from './cards';
import { drawArtist, drawCritter } from './critters';
import { CALM, type Piece } from './kit';
import { burst, chord, fanfare, key, knock, paper, pop, ribbit, ring, rustle, thump } from './jingle';
import { DRESSES, short, type Life } from './life';
import { play } from './sound';
import {
  COVER, CUT, EDGE, GAP, GUESTS, PW, TALL, TEETH, drawBit, drawCandle, drawCrate, drawCue, drawGloom, drawLeak, drawLight, drawPack, drawReel, drawRing, drawRoom, drawShock, drawSky, drawStack, drawStrip, drawView, makePack,
  type Bit, type Reel, type Rocket, type Room,
} from './table';

type Mode = 'crate' | 'pick' | 'pack' | 'cards' | 'wait' | 'end' | 'look';
const STOP = 44;
const JOLT = [0, 0, 1, 1, 2, 2, 3, 3, 4];
const NEVER = -99;
const PACK_TOP = 72;
const HOLD = 0.13;
const seconds = () => performance.now() / 1000;

export function buildCrates(dialog: HTMLDialogElement, life: Life, pieces: Piece[], pause: (on: boolean) => void) {
  const $ = <E extends HTMLElement>(q: string) => dialog.querySelector<E>(q)!;
  const canvas = $<HTMLCanvasElement>('.room');
  const [table, shake, fit, hand, name, odds, say, shelf, again, done, purse] = ['.table', '.shake', '.fit', '.hand', '.name', '.odds', '.say', '.finishes', '.again', '.done', '.purse'].map((q) => $(q));
  const cost = again.querySelector('b')!;
  const ctx = canvas.getContext('2d')!;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, CALM.matches ? Math.min(ms, 120) : ms));

  let room: Room;
  let mode: Mode = 'crate';
  let run = 0;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let cards: Card[] = [];
  let haul: Won[] = [];
  let packs: { id: string; title: string; foil: HTMLCanvasElement }[] = [];
  let [focus, slide, chosen, pickedAt, kickAt, big] = [1, 1, -1, NEVER, NEVER, 2];
  let settle = false;
  let [hits, tear, turn, tier, dark, moon, candle] = [0, 0, 0, -1, 0, -1.4, false];
  let [hitAt, openAt, tornAt, wonAt, cheerAt, roofAt] = Array<number>(6).fill(NEVER);
  let reel: Reel | null = null;
  let guests: number[] = [];
  let bits: Bit[] = [];
  let rockets: Rocket[] = [];

  const gap = () => Math.min(100, Math.max(62, room.w / 2 - 6));
  const wide = () => room.w / 2 >= gap() + PW / 2 - 6;

  function resize() {
    const { clientWidth: w, clientHeight: h } = dialog;
    if (!w || !h) return;
    const scale = h < TALL * 2 ? h / TALL : Math.max(2, Math.floor(h / TALL));
    big = scale;
    const rows = Math.ceil(h / scale);
    const top = -Math.floor((rows - TALL) / 2);
    room = drawRoom(Math.ceil(w / scale), top, top + rows);
    canvas.width = room.w;
    canvas.height = rows;
    canvas.style.width = `${room.w * scale}px`;
    canvas.style.height = `${rows * scale}px`;
    fit.style.transform = `translate(-50%, ${-top * scale}px) scale(${scale / 2})`;
    fit.style.width = `${(w / scale) * 2}px`;
    fit.style.setProperty('--wide', `${(w / scale) * 2}px`);
  }

  function draw(now: number) {
    const t = (clock = CALM.matches ? now : Math.floor(now * 12) / 12);
    const c = ctx;
    const m = Math.round(room.w / 2);
    const slab = (from: number, to: number) => c.drawImage(room.art, 0, from - room.top, room.w, to - from, 0, from, room.w, to - from);
    c.setTransform(1, 0, 0, 1, 0, -room.top);
    c.imageSmoothingEnabled = false;
    if (roofAt > 0) {
      drawSky(c, room, m, t, rockets);
      const k = t - roofAt;
      const up = Math.round(k * k * 520);
      if (up < 220 && !CALM.matches) {
        const h = 104 - room.top;
        const [roof, r] = sheet(room.w, h);
        r.drawImage(room.art, 0, 0); r.translate(0, -room.top); drawView(r, m, t, 0, 9, false);
        c.save(); c.translate(m, 52 - up); c.rotate(k * 0.35); c.drawImage(roof, -m, room.top - 52); c.restore();
      }
      slab(100, room.bottom);
      c.fillStyle = 'rgb(36 20 66 / .5)'; c.fillRect(0, 100, room.w, EDGE - 100);
    } else { slab(room.top, room.bottom); drawView(c, m, t, dark, moon, tier > 2 && t - wonAt < 2.4); }

    const spread = Math.min(66, m - 20);
    const glad = !CALM.matches && (t - cheerAt < 1 || tier > 2);
    const hop = (i: number, high: number) => (glad ? Math.round(Math.abs(Math.sin(t * 7 + i * 1.7)) * high) : 0);
    const row = (front: boolean) => GUESTS.forEach(({ x, y, kind }, i) => {
      if (guests[i] === undefined || Math.abs(x) > m + 12 || y > 8 === front) return;
      const k = (t - guests[i]) * 12;
      const sunk = CALM.matches ? 0 : k < 0 ? 40 : [30, 14, -4, -2, 0][Math.floor(k)] ?? 0;
      drawCritter(c, kind, m + x, (front ? EDGE - 1 - y : EDGE + 7) + sunk, x > 40 ? 'left' : x < -40 ? 'right' : 'down', 0, hop(i + 2, 12), Math.floor(t * 2 + i * 1.3) % 8 === 0);
    });
    const gasp = dark > 0.5;
    const lean = mode === 'crate' ? 0 : 1;
    row(false);
    drawArtist(c, m - spread, EDGE + 6 - hop(0, 10) - lean, gasp ? 'down' : 'right', 0, Math.floor(t * 2) % 9 === 4, DRESSES[life.s.dress] ?? DRESSES[0], 42, false);
    row(true);
    if (!reel) drawCritter(c, 'frog', m + spread, EDGE + 1 - lean * 2 + (gasp ? 5 : 0), 'left', (mode === 'pack' && tear > 0.1) || mode === 'pick' ? 1 : 0, hop(1, 18), !gasp && Math.floor(t * 2) % 7 === 3);
    slab(EDGE, room.bottom);

    if (tier > 1) drawLight(c, room, m, tier, CALM.matches ? 1 : Math.min(1, Math.max(0, (t - wonAt) * 3)), now, roofAt > 0);
    if (reel) { c.fillStyle = `rgb(50 24 50 / ${Math.min(0.42, (now - reel.from) * 0.3) * (1 - dark)})`; c.fillRect(0, room.top, room.w, room.bottom - room.top); }
    const torn = tornAt > 0 ? now - tornAt : -1;
    if (mode === 'crate' || mode === 'pick' || mode === 'pack' || (torn >= 0 && torn < 1.1)) drawCrate(c, m, 214, t, t - hitAt, hits, mode !== 'crate');
    if (mode === 'pick' || mode === 'pack' || (torn >= 0 && torn < 1.2)) drawFoils(c, m, now, torn);
    if (candle) drawCandle(c, m + Math.min(58, m - 26), t);
    if (dark > 0) drawGloom(c, room, m, dark, candle);
    if (reel) {
      const { n, k } = drawReel(c, room.w, m, reel, t, now);
      if (n !== reel.at) {
        if (reel.tiles[n] > 5 && k > 0.55) { for (let i = 0; i < 4; i++) ring(chord(i + reel.tiles[n] - 5), i * 0.05, 0.5, 0.06); ribbit(); }
        reel.at = n; ring(640 + k * 520, 0, 0.05, 0.05 + k * 0.05, 'square'); if (k > 0.72) knock();
      }
      c.save(); c.translate(m, 218); c.scale(2, 2);
      drawCritter(c, 'frog', 0, 0, 'down', k > 0.8 && !reel.taken ? 1 + (Math.floor(t * 6) % 2) : 0, 0, false);
      c.restore();
    }
    if (dark > 0.8 && Math.abs(moon) < 0.12) drawRing(c, m, t);
    for (const bit of bits) drawBit(c, bit, tier, t, now);
  }

  function drawFoils(c: CanvasRenderingContext2D, m: number, now: number, torn: number) {
    const lit = !CALM.matches;
    const rise = lit ? (1 - Math.min(1, (now - openAt) / 0.6)) ** 4 * 150 : 0;
    const gone = lit ? Math.min(1, (now - pickedAt) / 0.4) : 1;
    packs.forEach(({ foil }, i) => {
      if (i === chosen || (chosen >= 0 && gone >= 1)) return;
      const on = i === focus && chosen < 0;
      const x = m + (i - (wide() ? (packs.length - 1) / 2 : slide)) * gap();
      const bob = lit ? Math.sin(now * 2.4 + i * 1.3) * 2 : 0;
      const top = PACK_TOP + rise * (1 + i * 0.3) + bob - (on ? 7 : -4) + (chosen >= 0 ? gone * gone * 190 : 0);
      if (on) halo(c, x, top + 62, now);
      drawPack(c, foil, x, top, now + i * 0.6, { dim: on ? 0 : 0.34, shine: on ? 1 : 0.4 });
    });
    if (mode === 'pick' && !wide() && packs[focus]) { const x = m + (focus - slide) * gap(); drawPack(c, packs[focus].foil, x, PACK_TOP + rise - 7 + (lit ? Math.sin(now * 2.4 + focus * 1.3) * 2 : 0), now + focus * 0.6); }
    if (chosen < 0) return;
    const { foil } = packs[chosen];
    const ease = 1 - (1 - gone) ** 3;
    const from = (chosen - (wide() ? (packs.length - 1) / 2 : slide)) * gap();
    const kick = lit ? Math.max(0, 1 - (now - kickAt) / 0.11) : 0;
    const strain = mode === 'pack' ? tear : 0;
    const x = m + from * (1 - ease) + kick * (Math.round(tear * TEETH) % 2 ? 3 : -3) + (lit && strain > 0.6 ? Math.sin(now * 60) * (strain - 0.6) * 3 : 0);
    const top = PACK_TOP - 4 - Math.sin(gone * Math.PI) * 12 + kick * 2;
    if (torn < 0) {
      if (gone >= 1) halo(c, x, top + 62, now);
      drawLeak(c, x, top, tear, now, 0);
      drawPack(c, foil, x, top, now, { tear });
      if (!tear && gone >= 1 && lit) drawCue(c, x, top, now - pickedAt);
      return;
    }
    if (!lit) return;
    const after = Math.max(0, torn - HOLD);
    const fall = Math.max(0, torn - 0.78);
    const up = Math.min(1, after / 0.42);
    const spring = after ? 1 + 2.2 * (up - 1) ** 3 + 1.2 * (up - 1) ** 2 : 0;
    drawLeak(c, m, top + fall * fall * 700, 1, now, after ? Math.max(0, 1 - after / 0.8) : 0);
    if (torn < 1.14) drawStack(c, m, top, spring);
    drawPack(c, foil, m, top + fall * fall * 700, now, { tear: 1, open: after > 0 });
    if (!after) return;
    drawStrip(c, foil, m, top, after);
    if (after < 0.55) drawShock(c, m, top + CUT, after / 0.55);
    if (after < 0.3) { c.fillStyle = `rgb(255 244 208 / ${0.62 * (1 - after / 0.3)})`; c.fillRect(0, room.top, room.w, room.bottom - room.top); }
  }
  function halo(c: CanvasRenderingContext2D, x: number, y: number, now: number) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + (CALM.matches ? 0 : now * 0.35);
      c.fillStyle = `rgb(255 216 120 / ${i % 2 ? 0.12 : 0.2})`;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 96, y + Math.sin(a) * 96); c.lineTo(x + Math.cos(a + 0.28) * 96, y + Math.sin(a + 0.28) * 96); c.fill();
    }
    c.restore();
  }

  function tick(ms: number) {
    const now = ms / 1000;
    const dt = Math.min(0.05, now - last);
    last = now;
    slide += (focus - slide) * Math.min(1, CALM.matches ? 1 : dt * 13);
    if (reel && settle) reel.to += (STOP * GAP - reel.to) * Math.min(1, dt * 12);
    for (const b of bits) {
      if (b.still) continue;
      const leaf = b.kind === 'leaf';
      b.x += (b.vx + (leaf ? Math.sin(now * 2 + b.spin) * 14 : 0)) * dt;
      b.y += b.vy * dt;
      b.vy += (leaf ? 40 : 330) * dt;
      if (leaf) b.vy = Math.min(b.vy, 26 + (b.spin % 5) * 5);
      if (b.vy > 0 && b.y > b.floor) { b.y = b.floor; b.still = true; }
    }
    if ((mode === 'end' || mode === 'look' || tier > 1) && !CALM.matches) {
      const swing = Math.sin((now - wonAt) * 1.15);
      hand.style.setProperty('--turn', `${swing * 15}deg`);
      dialog.style.setProperty('--x', String(0.5 + swing * 0.5));
    }
    draw(now);
    frame = requestAnimationFrame(tick);
  }

  function make({ piece: id, tier: t, fresh }: Card, at: number) {
    const piece = pieces.find((p) => p.id === id)!;
    const el = Object.assign(document.createElement('div'), { className: `card ${TIERS[t].toLowerCase()}` });
    el.dataset.at = String(at);
    el.innerHTML = '<div class="face"><div class="pic"><img alt=""><u></u><em>Her signature here</em></div><p><span></span><b></b></p></div><div class="back"><canvas width="33" height="42"></canvas></div>';
    const image = el.querySelector('img')!;
    image.src = piece.small;
    image.style.aspectRatio = String(piece.ratio);
    image.style.setProperty('--ratio', String(piece.ratio));
    if (at > 1) { const full = new Image(); full.src = piece.full; full.decode().then(() => { image.src = piece.full; }, () => {}); }
    el.querySelector('span')!.textContent = piece.title;
    el.querySelector('b')!.textContent = TIERS[t] + (t === ECLIPSE && life.cards.number(id) ? ` No. ${life.cards.number(id)}` : '');
    if (fresh) el.querySelector('.face')!.append(Object.assign(document.createElement('s'), { textContent: 'New' }));
    drawCritter(el.querySelector('canvas')!.getContext('2d')!, 'frog', 16, 40, 'down');
    return el;
  }
  const tell = ({ piece, tier: t }: Card) => { say.textContent = `${TIERS[t]}, ${pieces.find((p) => p.id === piece)!.title}`; };
  const jolt = (n: number) => { shake.className = 'shake'; void shake.offsetWidth; if (n) shake.classList.add(`j${n}`); };

  function banner(t: number) {
    name.replaceChildren(...[...TIERS[t]].map((letter, i) => {
      const el = Object.assign(document.createElement('i'), { textContent: letter });
      el.style.setProperty('--n', String(i));
      ring(chord(i), 0.05 + i * 0.06, 0.5, 0.06);
      return el;
    }));
    odds.textContent = ODDS[t];
    name.className = `name on t${t}`;
    odds.className = `odds on t${t}`;
  }

  function spill(t: number) {
    if (CALM.matches) return;
    for (let i = 0; i < [0, 0, 14, 12, 22, 22, 30, 38, 84][t]; i++) {
      const side = i % 2 ? 1 : -1;
      const gem = t === 3 || t === 4 || (t > 4 && i % 4 === 0);
      bits.push({ x: room.w / 2 + side * 40, y: 190, vx: side * (10 + Math.random() * 130) * Math.min(1, room.w / 300), vy: -110 - Math.random() * 190, kind: gem ? 'gem' : 'coin', spin: i, floor: EDGE + 14 + Math.random() * 82, still: false });
      if (i < 26) ring(1800 + Math.random() * 1500, 0.25 + i * 0.045, 0.1, 0.022, 'square');
    }
  }
  function leaves(n: number) {
    if (CALM.matches) return;
    for (let i = 0; i < n; i++) bits.push({ x: Math.random() * room.w, y: room.top - 6 - Math.random() * 60, vx: (Math.random() - 0.5) * 26, vy: 20 + Math.random() * 40, kind: 'leaf', spin: i, floor: EDGE + 6 + Math.random() * 92, still: false });
  }

  function clear() {
    run++;
    [hits, tear, turn, tier, dark, moon, candle] = [0, 0, 0, -1, 0, -1.4, false];
    hitAt = openAt = tornAt = wonAt = cheerAt = roofAt = NEVER;
    reel = null;
    settle = false;
    packs = [];
    haul = [];
    [focus, slide, chosen, pickedAt, kickAt] = [1, 1, -1, NEVER, NEVER];
    dialog.classList.remove('choose');
    guests = [];
    bits = [];
    rockets = [];
    name.className = 'name';
    odds.className = 'odds';
    say.textContent = '';
    shelf.replaceChildren();
    hand.replaceChildren();
    jolt(0);
    dialog.classList.remove('over');
  }

  const label = () => {
    table.ariaLabel = { crate: 'Open the crate', pick: `Choose a pack, ${packs[focus]?.title}`, pack: 'Rip the pack', cards: 'Next card', wait: 'Opening', end: 'Your card', look: 'Your card' }[mode];
    table.style.cursor = mode === 'crate' || mode === 'pick' || mode === 'pack' || mode === 'cards' ? 'pointer' : 'default';
  };
  function setMode(next: Mode) { mode = next; label(); }

  const bar = () => Object.assign(document.createElement('img'), { src: iconUrl('bar'), alt: 'Gold bars', width: 26, height: 26 });
  function refresh() {
    if (!dialog.open) return;
    const { price, way, s: { bars } } = life.cards;
    purse.replaceChildren(short(life.s.coins), ...(bars ? [bar(), String(bars)] : []));
    cost.className = way === 'gold' ? '' : 'gift';
    cost.replaceChildren(...(way === 'gold' ? [short(price)] : way === 'bar' ? [bar(), '1'] : ['Free']));
    (again as HTMLButtonElement).disabled = life.s.coins < price;
  }
  async function finish() {
    const mine = run;
    const { tier: won, piece } = cards.at(-1)!;
    track('house_card_won', { item: TIERS[won], piece });
    setMode('end');
    heap();
    dialog.classList.add('over');
    refresh();
    await wait(450);
    if (mine === run && dialog.open) ((again as HTMLButtonElement).disabled || again.hidden ? done : again).focus({ preventScroll: true });
  }

  async function dusk(mine: number) {
    await wait(420);
    rustle(0, 0.6, 0.2, 300);
    for (let i = 0; i <= 20; i++) {
      if (run !== mine) return;
      moon = -1.3 + (i / 20) * 1.3;
      dark = Math.min(1, Math.max(0, (i - 3) / 16));
      if (i % 5 === 0) thump();
      await wait(CALM.matches ? 0 : 84);
    }
    for (const ms of [620, 520, 420]) { if (run !== mine) return; thump(0, 0.7); thump(0.16, 0.4); jolt(1); await wait(ms); }
    rustle(0, 0.32, 0.35, 5200);
    candle = true;
    await wait(700);
  }

  async function reveal(card: Card, el: HTMLElement) {
    const mine = run;
    const gone = () => run !== mine;
    const t = card.tier;
    if (t === ECLIPSE) await dusk(mine);
    else await wait(t > 3 ? 620 : 300);
    if (gone()) return;
    if (reel) reel.taken = true;
    const slow = CALM.matches ? 0 : t < 2 ? 520 : 1250;
    el.style.setProperty('--long', `${slow}ms`);
    el.classList.add('slam', 'up');
    rustle(0, Math.max(0.1, slow / 1000), 0.1, 1200);
    if (slow > 600) for (let i = 0; i < 5; i++) ring(key(i * 2 - 5), i * 0.2, 0.5, 0.035 + i * 0.008);
    await wait(slow * 0.45);
    if (gone()) return;
    reel = null;
    await wait(slow * 0.5);
    if (gone()) return;
    tell(card);
    thump(0, 0.35 + JOLT[t] * 0.12);
    rustle(0, 0.16, 0.3 + JOLT[t] * 0.08, 500);
    jolt(JOLT[t]);
    if (t === ECLIPSE) {
      await wait(1000);
      if (gone()) return;
      el.classList.add('signing');
      rustle(0, 0.5, 0.12, 4200);
      await wait(1500);
      if (gone()) return;
    }
    wonAt = cheerAt = clock = seconds();
    tier = t;
    guests = GUESTS.slice(0, t === ECLIPSE ? GUESTS.length : t).map((_, i) => wonAt + i * 0.06);
    if (t < 2) { if (t) [0, 7, 12].forEach((step, i) => ring(key(step), i * 0.07, 0.9, 0.08)); void finish(); return; }
    banner(t);
    fanfare(t);
    ribbit(0.2);
    spill(t);
    el.classList.add('show');
    if (t < ECLIPSE) {
      leaves(t * 14);
      if (t > 4) { await wait(900); if (gone()) return; leaves(t * 9); }
      await wait(700);
      if (!gone()) void finish();
      return;
    }
    dark = 0;
    candle = false;
    roofAt = wonAt;
    jolt(4);
    rustle(0, 1.2, 0.6, 260);
    thump(0, 0.9);
    thump(0.12, 0.7);
    leaves(90);
    for (let i = 0; i < 12; i++) ring(chord(i) * 2, 0.9 + i * 0.09, 1.2, 0.04);
    for (let i = 0; i < 9; i++) {
      if (gone()) return;
      if (!CALM.matches) rockets.push({ x: room.w / 2 + (Math.random() - 0.5) * room.w * 0.8, y: 20 + Math.random() * 50, born: clock, tone: i });
      thump(0, 0.3);
      rustle(0.02, 0.5, 0.2, 1400);
      if (i % 2) leaves(50);
      if (i % 3 === 1) spill(5);
      if (i === 7) void finish();
      await wait(420);
    }
  }

  async function next() {
    const mine = run;
    setMode('wait');
    if (turn) { hand.children[turn - 1].classList.add('away'); paper(); }
    const el = hand.children[turn] as HTMLElement;
    const card = cards[turn];
    if (turn++ < 2) {
      await wait(60);
      if (run !== mine) return;
      el.classList.add('up');
      tell(card);
      paper();
      knock(0.1);
      ring(key((turn - 1) * 4), 0.05, 0.7, 0.07);
      setMode('cards');
      return;
    }
    if (CALM.matches) { void reveal(card, el); return; }
    const tiles = Array.from({ length: STOP + 12 }, roll);
    const side = Math.random() < 0.5 ? -1 : 1;
    const lure = [6, 7, 8, 8];
    for (const at of [STOP + side, STOP - 5, STOP - 11, STOP - 19]) tiles[at] = lure[Math.floor(Math.random() * lure.length)];
    tiles[STOP] = card.tier;
    const long = 5.8;
    reel = { tiles, from: seconds(), long, to: STOP * GAP + side * (8 + Math.random() * 12), at: 0, taken: false };
    rustle(0, 0.5, 0.25, 900);
    await wait(long * 1000 + 60);
    if (run !== mine || !reel) return;
    settle = true;
    await wait(320);
    if (run !== mine) return;
    ring(key(12), 0, 0.5, 0.1);
    void reveal(card, el);
  }

  const buzz = (shape: number | number[]) => { if (!CALM.matches) navigator.vibrate?.(shape); };
  function foil(n: number, x: number, power: number) {
    if (CALM.matches) return;
    for (let i = 0; i < n; i++) bits.push({ x, y: PACK_TOP + CUT - 4, vx: (Math.random() - 0.5) * 190 * power, vy: -40 - Math.random() * 170 * power, kind: 'foil', spin: Math.floor(Math.random() * 40), floor: EDGE + 14 + Math.random() * 84, still: false });
  }
  // The foil holds, then gives a tooth at a time.
  function stretch(to: number) {
    const teeth = to * TEETH;
    const before = Math.floor(tear * TEETH + 0.001);
    const now = Math.floor(teeth);
    tear = Math.max(tear, Math.min(1, (now + (teeth - now) ** 3 * 0.8) / TEETH));
    for (let n = before + 1; n <= now; n++) {
      const k = n / TEETH;
      pop(k);
      buzz(6 + Math.round(k * 12));
      kickAt = seconds();
      foil(4 + Math.round(k * 6), room.w / 2 - PW / 2 + k * PW, 0.5 + k * 0.6);
    }
    if (tear >= 1) void rip();
  }

  async function rip() {
    const mine = run;
    setMode('wait');
    tear = 1;
    track('house_pack_ripped', { item: packs[chosen].title, seconds: Math.round(seconds() - pickedAt) });
    tornAt = seconds();
    await wait(HOLD * 1000);
    if (run !== mine) return;
    burst();
    buzz([50, 30, 90]);
    jolt(3);
    for (const k of [0.1, 0.3, 0.5, 0.7, 0.9]) foil(16, room.w / 2 - PW / 2 + k * PW, 1.5);
    await wait(1000);
    if (run !== mine) return;
    hand.replaceChildren(...cards.map(make));
    void next();
  }

  let ripping = false;
  async function pull() {
    if (ripping) return;
    ripping = true;
    const mine = run;
    for (let n = Math.floor(tear * TEETH) + 1; n <= TEETH && run === mine && mode === 'pack'; n++) { stretch(n / TEETH); await wait(105 - n * 5.5); }
    ripping = false;
  }

  function aim(to: number) {
    const next = Math.max(0, Math.min(packs.length - 1, to));
    if (next === focus) return;
    focus = next;
    paper();
    ring(key(focus * 4), 0, 0.3, 0.05);
    say.textContent = packs[focus].title;
    label();
  }
  function choose() {
    if (seconds() - openAt < 0.5) return;
    chosen = focus;
    pickedAt = seconds();
    cards = life.cards.pick(chosen);
    new Image().src = pieces.find((p) => p.id === cards[2].piece)!.full;
    dialog.classList.remove('choose');
    setMode('pack');
    say.textContent = packs[chosen].title;
    rustle(0, 0.25, 0.3, 2400);
    for (const [i, step] of [0, 7, 12].entries()) ring(key(step), i * 0.06, 0.6, 0.08);
    track('house_pack_picked', { item: packs[chosen].title, crates: life.cards.s.opened, spot: ['left', 'middle', 'right'][chosen], finish: TIERS[cards[2].tier] });
  }
  function touched(clientX: number) {
    const x = clientX / big - (dialog.clientWidth / big - room.w) / 2;
    const at = (x - room.w / 2) / gap() + (wide() ? (packs.length - 1) / 2 : slide);
    return Math.max(0, Math.min(packs.length - 1, Math.round(at)));
  }

  function tap() {
    if (mode === 'crate') {
      hits++;
      hitAt = clock;
      knock();
      if (hits === 2) paper(0.03);
      if (hits < 3) return;
      openAt = seconds();
      setMode('pick');
      dialog.classList.add('choose');
      say.textContent = packs[focus]?.title ?? '';
      paper(0.08);
      ring(key(0), 0.1, 0.6, 0.08);
      ring(key(7), 0.18, 0.8, 0.08);
    } else if (mode === 'pick') choose();
    else if (mode === 'pack') { if (seconds() - pickedAt > 0.4) void pull(); } else if (mode === 'cards') void next();
  }

  let from: number | null = null;
  let dragged = false;
  let start = 0;
  table.addEventListener('pointerdown', (e) => { from = e.clientX; dragged = false; start = tear; });
  table.addEventListener('pointermove', (e) => {
    const { width, height } = dialog.getBoundingClientRect();
    dialog.style.setProperty('--x', String(e.clientX / width));
    dialog.style.setProperty('--y', String(e.clientY / height));
    if (mode === 'pick' && from === null && e.pointerType === 'mouse' && wide()) aim(touched(e.clientX));
    if (from === null || (mode !== 'pack' && mode !== 'pick')) return;
    const d = e.clientX - from;
    if (Math.abs(d) < 6) return;
    if (!dragged) { dragged = true; table.setPointerCapture(e.pointerId); }
    if (mode === 'pick') { if (Math.abs(d) > 44) { aim(focus - Math.sign(d)); from = e.clientX; } return; }
    if (ripping || seconds() - pickedAt < 0.4) return;
    stretch(Math.min(1, start + Math.abs(d) / (PW * big * 0.95)));
  });
  for (const type of ['pointerup', 'pointercancel']) table.addEventListener(type, () => {
    if (dragged && mode === 'pack' && tear > 0.8) void pull();
    from = null;
  });
  table.addEventListener('click', (e) => {
    if (!dragged && mode === 'pick' && e.detail) { const at = touched(e.clientX); const same = at === focus; aim(at); if (same || wide()) tap(); } else if (!dragged) tap();
    dragged = false;
  });
  table.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code];
    if (way && mode === 'pick') { e.preventDefault(); aim(focus + way); }
    if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tap(); }
  });

  function show() {
    pause(true);
    if (!dialog.open) dialog.showModal();
    resize();
    refresh();
    table.focus({ preventScroll: true });
    cancelAnimationFrame(frame);
    last = seconds();
    frame = requestAnimationFrame(tick);
  }

  function open() {
    const paid = life.cards.way;
    const crate = life.cards.open();
    if (!crate) { play('no'); return false; }
    track('house_crate_bought', { item: paid, crates: life.cards.s.opened });
    clear();
    const mine = run;
    packs = crate.packs.map((id, i) => ({ id, title: pieces.find((p) => p.id === id)!.title, foil: makePack(null, i) }));
    focus = slide = Math.floor(packs.length / 2);
    packs.forEach(async (pack, i) => {
      const { small, ratio } = pieces.find((p) => p.id === pack.id)!;
      const image = new Image();
      image.src = small;
      const ok = await image.decode().then(() => true, () => false);
      if (!ok || mine !== run) return;
      const w = Math.min(COVER.w, Math.round(COVER.h * ratio));
      pack.foil = makePack(pixelate(image, w, Math.max(1, Math.round(w / ratio))), i);
    });
    again.hidden = false;
    setMode('crate');
    show();
    if (paid === 'gold' || paid === 'bar') play('coin');
    return true;
  }

  function won(prizes: Won[]) {
    clear();
    again.hidden = true;
    haul = [...prizes].sort((a, b) => b.tier - a.tier || Number(b.fresh) - Number(a.fresh));
    cards = [haul[0]];
    setMode('wait');
    show();
    const el = make(cards[0], 2);
    hand.replaceChildren(el);
    void reveal(cards[0], el);
  }
  function heap() {
    const total = haul.reduce((sum, { times }) => sum + times, 0);
    if (total < 2) return;
    const fits = matchMedia('(max-width: 52rem) and (min-height: 34.01rem)').matches ? 6 : 12;
    const most = haul.length > fits ? fits - 1 : haul.length;
    shelf.replaceChildren(...haul.slice(0, most).map(({ piece, tier: t, times }, i) => {
      const { small, title } = pieces.find(({ id }) => id === piece)!;
      const el = Object.assign(document.createElement('span'), { className: `prize t${t}` });
      el.style.setProperty('--n', String(i));
      el.append(Object.assign(document.createElement('img'), { src: small, alt: `${TIERS[t]} ${title}` }), Object.assign(document.createElement('b'), { textContent: `${TIERS[t]}${times > 1 ? ` × ${times}` : ''}` }));
      ring(chord(i), 0.1 + i * 0.07, 0.5, 0.06);
      return el;
    }), ...(most < haul.length ? [Object.assign(document.createElement('span'), { className: 'prize more', textContent: `+ ${haul.slice(most).reduce((sum, { times }) => sum + times, 0)}` })] : []));
    say.textContent = `${total} better cards`;
  }

  function look(piece: string, t: number) {
    clear();
    again.hidden = true;
    setMode('look');
    show();
    tier = t;
    wonAt = seconds() - 5;
    if (t === ECLIPSE) roofAt = seconds() - 5;
    const card = { piece, tier: t, fresh: false };
    const el = make(card, 2);
    el.classList.add('slam', 'up', 'show', 'signing', 'set');
    hand.replaceChildren(el);
    tell(card);
    name.textContent = TIERS[t];
    name.className = `name on t${t}`;
    odds.textContent = ODDS[t];
    odds.className = `odds on t${t}`;
    const mine = life.cards.tiers(piece);
    if (mine.length > 1) shelf.replaceChildren(...mine.map((other) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', textContent: `${TIERS[other]} × ${life.cards.count(piece, other)}` });
      button.ariaPressed = String(other === t);
      button.addEventListener('click', () => { play('page'); look(piece, other); shelf.querySelector<HTMLElement>('[aria-pressed=true]')?.focus(); });
      return button;
    }));
    dialog.classList.add('over');
    done.focus({ preventScroll: true });
  }

  again.addEventListener('click', () => open());
  done.addEventListener('click', () => dialog.close());
  const shut = () => mode === 'end' || mode === 'look';
  dialog.addEventListener('cancel', (e) => { if (!shut()) e.preventDefault(); });
  dialog.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !shut()) e.preventDefault(); });
  dialog.addEventListener('close', () => { track('house_crate_closed', { item: mode }); clear(); cancelAnimationFrame(frame); pause(false); });
  new ResizeObserver(() => dialog.open && resize()).observe(dialog);

  return { open, won, look, refresh };
}
