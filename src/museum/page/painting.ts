import { track, watched } from '../../lib/track';
import type { Dir } from '../art';
import { CALM, type Piece, type Player, type Spot } from '../kit';
import { short, type Life } from '../life';
import { GRANDEST } from '../prints';
import { play, prize } from '../sound';
import { WAYS } from './controls';
import { $, make } from './dom';
import { buildShine, type Prize } from './shine';
import { secondsFrom } from './visits';

interface Needs {
  life: Life;
  game: Pick<Player, 'burst' | 'tell'> & { paused: boolean; keys: Set<Dir> };
  total: number;
  shout(text: string): void;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function buildPainting({ life, game, total, shout }: Needs) {
  const dialog = $<HTMLDialogElement>('.piece');
  const stage = $('.stage');
  const pixels = stage.querySelector('canvas')!;
  const photo = stage.querySelector('img')!;
  const today = $('.today');
  const links = dialog.querySelector<HTMLElement>('.ways')!;
  const buy = dialog.querySelector<HTMLButtonElement>('.buy')!;
  const order = dialog.querySelector<HTMLAnchorElement>('.order')!;
  const shine = buildShine(dialog, stage);
  const seen = new Set<string>();
  let run = 0;
  let openedAt = 0;
  let openPiece = '';
  let finished = false;
  let inGallery = false;
  let sealed = 0;
  let owed: (Prize & { spot: Spot }) | null = null;

  function tally(n: number) {
    today.querySelector('span')!.textContent = `${n} of ${life.pieces.length} today${life.nextLook && !owed ? `, next +${short(life.nextLook)}` : ''}`;
    today.querySelector('b')!.style.scale = `${n / life.pieces.length} 1`;
  }

  function seal(ms: number) {
    clearTimeout(sealed);
    links.inert = ms > 0;
    sealed = ms > 0 ? window.setTimeout(() => seal(0), ms) : 0;
  }

  function pay() {
    shine.cool();
    if (!owed) return seal(0);
    const won = owed;
    owed = null;
    prize(won.streak, won.all);
    tally(won.streak);
    const count = shine.reveal(won);
    if (CALM.matches) return seal(0);
    seal(won.all ? 2300 : 1200);
    shine.burst(count, won);
  }

  function priced() {
    const grade = life.grade(buy.value);
    const full = grade >= GRANDEST;
    buy.disabled = grade > 0 && (full || !inGallery);
    buy.textContent = !grade ? `Buy a print, ${short(life.printPrice(buy.value))}`
      : !inGallery ? 'Print is yours'
      : full ? 'As grand as it gets'
      : `Make it grander, ${short(life.liftPrice(buy.value))}`;
  }

  function describe(piece: Piece, spot: Spot) {
    $('#piece-title').textContent = piece.title;
    dialog.querySelector('.facts')!.textContent = piece.facts.join(', ');
    dialog.querySelector('.words')!.replaceChildren(...piece.text.map((t) => make('p', { textContent: t })));
    dialog.querySelector<HTMLAnchorElement>('.more')!.href = piece.href;
    order.hidden = !piece.print;
    if (piece.print) order.href = piece.print;
    buy.hidden = !spot.print;
    inGallery = Boolean(spot.mine);
    buy.value = piece.id;
    priced();
    stage.style.setProperty('--ratio', String(piece.ratio));
    photo.alt = piece.alt;
    photo.style.opacity = '0';
  }

  function draw(source: HTMLCanvasElement | HTMLImageElement, w: number, ratio: number) {
    pixels.width = w;
    pixels.height = Math.max(1, Math.round(w / ratio));
    const ctx = pixels.getContext('2d')!;
    ctx.imageSmoothingEnabled = source === photo;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, pixels.width, pixels.height);
  }

  async function show(spot: Spot) {
    const piece = spot.piece!;
    const mine = ++run;
    game.paused = true;
    game.keys.clear();
    seen.add(piece.id);
    const paid = life.look(piece.id);
    owed = paid.coins ? { ...paid, spot } : null;
    shine.clear();
    tally(life.pieces.length - life.unlooked.length - (owed ? 1 : 0));
    openedAt = watched();
    openPiece = piece.title;
    track('museum_artwork_opened', { item: piece.title, seen: seen.size, day: life.s.day });
    if (seen.size === total && !finished) { finished = true; track('museum_all_seen', { seen: total }); }
    describe(piece, spot);
    draw(spot.pixels!, spot.pixels!.width, piece.ratio);
    dialog.showModal();
    dialog.focus();
    // A slow connection still lets her leave after five seconds.
    seal(CALM.matches ? 0 : 5000);
    photo.src = piece.full;
    let step = 0;
    const still = CALM.matches;
    if (!still) shine.heat(step++, owed);
    const pulse = still ? 0 : window.setInterval(() => (mine === run ? shine.heat(step < 5 ? step++ : (step = 4), owed) : clearInterval(pulse)), 75);
    const [loaded] = await Promise.all([photo.decode().then(() => true, () => false), wait(still ? 0 : 360)]);
    clearInterval(pulse);
    if (mine !== run) return;
    if (!loaded) return pay();
    if (!CALM.matches) {
      for (const [i, w] of [72, 104, 152, 224, 340, 520].entries()) {
        draw(photo, w, piece.ratio);
        shine.heat(6 + i, owed);
        await wait(100 - i * 7);
        if (mine !== run) return;
      }
    }
    photo.style.opacity = '1';
    pay();
  }

  buy.addEventListener('click', () => {
    const { coins } = life.s;
    const grade = life.grade(buy.value);
    const cost = grade ? life.liftPrice(buy.value) : life.printPrice(buy.value);
    if (!(grade ? life.lift(buy.value) : life.buyPrint(buy.value))) { play('no'); buy.textContent = `${short(cost - coins)} more coins to go`; return; }
    play(grade ? 'secret' : 'jackpot');
    track(grade ? 'museum_print_lifted' : 'museum_print_bought', { item: openPiece, level: grade + 1 });
    if (inGallery) { dialog.close(); return; }
    priced();
    shout('Print is yours');
  });
  order.addEventListener('click', () => track('print_order_opened', { item: openPiece }));

  dialog.addEventListener('close', () => {
    run++;
    seal(0);
    shine.cool();
    game.paused = false;
    if (owed) {
      const { coins, all, spot } = owed;
      owed = null;
      play(all ? 'jackpot' : 'gold');
      game.burst('coin', spot.x, spot.y - 50, all ? 90 : 34);
      game.tell(`${all ? 'Every painting today! ' : ''}+${short(coins)} coins and a gold bar`);
    }
    track('museum_artwork_closed', { item: openPiece, seconds: secondsFrom(openedAt) });
  });
  dialog.querySelector('.back')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => (e.target as HTMLElement).matches('.piece, .hang') && !sealed && dialog.close());
  dialog.addEventListener('cancel', (e) => sealed && e.preventDefault());
  addEventListener('keydown', (e) => {
    if (!dialog.open) return;
    if (e.code === 'Escape' && sealed) e.preventDefault();
    const dir = WAYS[e.code];
    if (!dir || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (sealed || e.repeat) return;
    dialog.close();
    game.keys.add(dir);
  }, { capture: true });

  return { show, seen: () => seen.size };
}
