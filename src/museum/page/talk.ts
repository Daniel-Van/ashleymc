import { track } from '../../lib/track';
import type { Dir } from '../art';
import { CALM, type Ask, type Line, type Spot } from '../kit';
import { play } from '../sound';
import { $, make } from './dom';

export function buildTalk(game: { paused: boolean; keys: Set<Dir> }, act: HTMLElement) {
  const talk = $('.talk');
  const text = talk.querySelector('p')!;
  const next = talk.querySelector('button')!;
  const row = talk.querySelector('div')!;
  let lines: Line[] = [];
  let asks: Ask[] = [];
  let speaker = '';
  let heard: (() => void) | undefined;
  let typing = 0;

  const question = (ask: Ask) => {
    const button = make('button', { type: 'button', className: 'ask', textContent: ask.q });
    button.addEventListener('click', () => {
      asks = ask.done ? [] : asks.filter((other) => other !== ask);
      heard = ask.done;
      lines = [...ask.a];
      play('soft');
      sayLine();
    });
    return button;
  };

  function sayLine() {
    const said = lines.shift()!;
    const [who, line] = typeof said === 'string' ? [speaker, said] : said;
    speaker = who;
    $('#talk-who').textContent = who;
    clearInterval(typing);
    text.textContent = CALM.matches ? line : '';
    const over = !lines.length;
    next.textContent = !over ? 'Next' : 'Bye';
    row.replaceChildren(...(over ? asks.map(question) : []), next);
    if (over) { heard?.(); heard = undefined; }
    row.querySelector('button')!.focus({ preventScroll: true });
    let i = 0;
    if (!CALM.matches) typing = window.setInterval(() => {
      text.textContent = line.slice(0, ++i);
      if (i >= line.length) clearInterval(typing);
    }, 24);
  }

  function end() {
    clearInterval(typing);
    talk.hidden = true;
    act.classList.remove('away');
    game.paused = false;
  }
  next.addEventListener('click', () => (lines.length ? sayLine() : end()));

  return {
    end,
    get open() { return !talk.hidden; },
    pressFirst() { row.querySelector('button')!.click(); },
    start(spot: Spot) {
      const words = typeof spot.talk === 'function' ? spot.talk() : spot.talk!;
      game.paused = true;
      game.keys.clear();
      track('museum_talked', { item: words.who });
      lines = [...words.lines];
      asks = [...(words.asks ?? [])];
      heard = undefined;
      speaker = words.who;
      talk.hidden = false;
      act.classList.add('away');
      sayLine();
    },
  };
}
