import { STICKERS } from '../gifts';
import { play } from '../sound';
import type { Emote } from '../wire';
import { $, buttonIcon, make } from './dom';

const nameOf = (word: string) => (word === 'hi' ? 'Say hi' : word === 'heart' ? 'Heart' : STICKERS.find(({ id }) => id === word)!.name);

export function buildCompany() {
  const here = $('.here');
  const wave = $('.wave');
  const says = $('.says');
  const chat = $<HTMLButtonElement>('.chat');
  let near = 0;
  let spoken = '';

  chat.append(buttonIcon('chat', 34));
  chat.addEventListener('click', () => { chat.ariaExpanded = String(chat.ariaExpanded === 'false'); play('soft'); chat.blur(); });
  $('.view').addEventListener('pointerdown', () => { chat.ariaExpanded = 'false'; });

  return {
    count(others: number, live: boolean) {
      here.hidden = !live;
      here.textContent = `${others + 1} here`;
      near = others;
    },
    refresh(stickers: string[]) {
      const words = near || stickers.length ? ['hi', 'heart', ...stickers] : [];
      wave.hidden = !words.length;
      if (words.join() === spoken) return;
      spoken = words.join();
      says.replaceChildren(...words.map((word) => {
        const name = nameOf(word);
        const button = make('button', { type: 'button', value: word, title: name });
        button.setAttribute('aria-label', name);
        button.append(buttonIcon(`sticker-${word}`, 34));
        return button;
      }));
    },
    listen(said: (emote: Emote) => void) {
      says.addEventListener('click', (e) => {
        const button = (e.target as HTMLElement).closest('button');
        if (!button) return;
        said(button.value as Emote);
        button.blur();
      });
    },
  };
}
