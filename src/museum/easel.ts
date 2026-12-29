import type { Life } from './life';
import { drawSketch } from './sketch';
import { play } from './sound';
import { DRAW, INKS } from './wire';

const blank = '0'.repeat(DRAW.w * DRAW.h);
const NAMES = ['White', 'Plum', 'Grey', 'Brown', 'Red', 'Orange', 'Yellow', 'Green', 'Dark green', 'Light blue', 'Blue', 'Navy', 'Purple', 'Pink', 'Peach', 'Dark brown'];

export function buildEasel(life: Life, hung: () => void): Node[] {
  let art = [...(life.s.sketch || blank)];
  let color = 1;
  let size = 1;
  let filling = false;
  const past: string[] = [];
  const make = (text: string, run: () => void, extra: Partial<HTMLButtonElement> = {}) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick: run, ...extra });

  const canvas = Object.assign(document.createElement('canvas'), { width: DRAW.w, height: DRAW.h, className: 'paper', tabIndex: 0 });
  canvas.setAttribute('aria-label', 'Your painting');
  const ctx = canvas.getContext('2d')!;
  const show = () => {
    ctx.drawImage(drawSketch(art.join('')), 0, 0);
    undo.disabled = !past.length;
    hang.disabled = art.join('') === blank;
  };
  const keep = () => { life.s.sketch = art.join(''); life.save(); };
  const remember = () => { past.push(art.join('')); if (past.length > 40) past.shift(); };

  const dot = (x: number, y: number) => {
    const from = size > 2 ? -1 : 0;
    for (let dy = from; dy < size + from; dy++) for (let dx = from; dx < size + from; dx++) {
      const [cx, cy] = [x + dx, y + dy];
      if (cx >= 0 && cy >= 0 && cx < DRAW.w && cy < DRAW.h) art[cy * DRAW.w + cx] = color.toString(16);
    }
  };
  const pour = (x: number, y: number) => {
    const old = art[y * DRAW.w + x];
    const next = color.toString(16);
    if (old === next) return;
    const todo = [[x, y]];
    while (todo.length) {
      const [cx, cy] = todo.pop()!;
      if (cx < 0 || cy < 0 || cx >= DRAW.w || cy >= DRAW.h || art[cy * DRAW.w + cx] !== old) continue;
      art[cy * DRAW.w + cx] = next;
      todo.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
  };
  const at = (e: PointerEvent): [number, number] => {
    const box = canvas.getBoundingClientRect();
    return [Math.floor(((e.clientX - box.left) / box.width) * DRAW.w), Math.floor(((e.clientY - box.top) / box.height) * DRAW.h)];
  };

  let last: [number, number] | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    remember();
    const [x, y] = at(e);
    if (filling) pour(x, y);
    else { last = [x, y]; dot(x, y); }
    show();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!last || !e.isPrimary) return;
    const [x, y] = at(e);
    const far = Math.max(1, Math.abs(x - last[0]), Math.abs(y - last[1]));
    for (let i = 1; i <= far; i++) dot(Math.round(last[0] + ((x - last[0]) * i) / far), Math.round(last[1] + ((y - last[1]) * i) / far));
    last = [x, y];
    show();
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { last = null; keep(); });

  const group = (label: string, className: string, ...kids: HTMLButtonElement[]) => {
    const box = Object.assign(document.createElement('div'), { className });
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', label);
    box.append(...kids);
    return box;
  };
  const press = (buttons: HTMLButtonElement[], i: number) => buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  const inks = INKS.map((ink, i) => {
    const button = make('', () => { color = i; press(inks, i); });
    button.style.background = ink;
    button.setAttribute('aria-label', NAMES[i]);
    return button;
  });
  press(inks, 1);
  const tools = ['Thin', 'Thick', 'Fill'].map((name, i) => make(name, () => { filling = i === 2; if (i < 2) size = i ? 3 : 1; press(tools, i); }));
  press(tools, 0);
  const undo = make('Undo', () => { const before = past.pop(); if (before) art = [...before]; show(); keep(); });
  const clear = make('Clear', () => { remember(); art = [...blank]; show(); keep(); });
  const hang = make('Hang it up', () => {
    life.hangUp(art.join(''));
    life.s.sketch = '';
    life.save();
    play('pick');
    hung();
  }, { className: 'hang' });
  show();
  return [canvas, group('Colours', 'inks', ...inks), group('Tools', 'tools', ...tools, undo, clear, hang)];
}
