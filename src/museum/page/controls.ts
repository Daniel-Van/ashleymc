import { track } from '../../lib/track';
import type { Dir } from '../art';
import { $ } from './dom';

export const WAYS: Record<string, Dir> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};

interface Needs {
  game: {
    keys: Set<Dir>;
    holding: boolean;
    hurry: boolean;
    readonly canJump: boolean;
    act(): void;
    press(x: number, y: number): void;
    drag(x: number, y: number): void;
    release(): void;
    type(key: string): boolean | undefined;
    toggleFlight(): void;
  };
  ui: { show(name: 'bag' | 'teleport'): void; pick(i: number): void; turn(by: number): void };
  talk: { readonly open: boolean; end(): void; pressFirst(): void };
  act: HTMLButtonElement;
  offered(): string;
}

export function buildControls({ game, ui, talk, act, offered }: Needs) {
  const view = $('.view');
  let keyed = false;
  const letGo = () => { game.holding = false; };
  act.addEventListener('pointerdown', (e) => { e.preventDefault(); game.act(); game.holding = true; });
  act.addEventListener('click', (e) => { if (!e.detail) game.act(); act.blur(); });
  view.addEventListener('pointerdown', (e) => {
    if (talk.open || !e.isPrimary) return;
    view.setPointerCapture(e.pointerId);
    track('house_tap', { item: offered() || 'ground', x: Math.round((e.clientX / innerWidth) * 100), y: Math.round((e.clientY / innerHeight) * 100) });
    game.press(e.clientX, e.clientY);
  });
  view.addEventListener('pointermove', (e) => e.isPrimary && game.drag(e.clientX, e.clientY));
  for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, (e) => { if (e.isPrimary) { letGo(); game.release(); } });
  view.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > 4) ui.turn(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  view.addEventListener('contextmenu', (e) => e.preventDefault());

  addEventListener('keydown', (e) => {
    if (document.body.classList.contains('scene')) { game.hurry ||= e.code === 'Escape' && !document.querySelector('.loading'); return; }
    if (document.querySelector('dialog[open], .loading') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (talk.open) {
      if (e.code === 'Escape') talk.end();
      if (e.code === 'KeyE' && !e.repeat) talk.pressFirst();
      return;
    }
    if (!e.repeat && e.key.length === 1 && game.type(e.key)) return;
    const dir = WAYS[e.code];
    if (dir) { if (!keyed) { keyed = true; track('house_keys'); } e.preventDefault(); game.keys.add(dir); return; }
    if (!e.repeat && (e.code === 'KeyB' || e.code === 'KeyI')) { e.preventDefault(); ui.show('bag'); return; }
    if (!e.repeat && e.code === 'KeyF') { game.toggleFlight(); return; }
    if (!e.repeat && e.code === 'KeyT' && game.canJump) { e.preventDefault(); ui.show('teleport'); return; }
    if (/^Digit[1-8]$/.test(e.code)) { ui.pick(Number(e.code.at(-1)) - 1); return; }
    const onControl = (e.target as HTMLElement).closest('a, button');
    if (!e.repeat && (e.code === 'KeyE' || (!onControl && (e.code === 'Space' || e.code === 'Enter')))) { e.preventDefault(); game.act(); game.holding = true; }
  });
  addEventListener('keyup', (e) => { if (WAYS[e.code]) game.keys.delete(WAYS[e.code]); else letGo(); });
  addEventListener('blur', () => { game.keys.clear(); letGo(); game.release(); });
}
