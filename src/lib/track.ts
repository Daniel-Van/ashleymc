type Detail = Record<string, string | number | undefined>;
declare global {
  interface Window { gtag?: (...args: unknown[]) => void; clarity?: (...args: unknown[]) => void }
}

const context: Detail = {};
const counts = new Map<string, number>();
let waiting: [string, Detail][] | null = [];
let last = '';
let refused = false;

let away = 0;
let hiddenAt = document.hidden ? performance.now() : 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = performance.now();
  else { away += performance.now() - hiddenAt; hiddenAt = 0; }
}, { capture: true });
// Milliseconds the page has actually been on screen.
export const watched = () => (hiddenAt || performance.now()) - away;

const send = (name: string, detail: Detail) => {
  window.gtag?.('event', name, detail);
  window.clarity?.('event', name);
};

export const clip = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim().slice(0, 90);
// Prices and counts change all the time, so one action keeps one name.
export const plain = (text: string) => clip(text.replace(/,?\s*\d[\d.,]*[KMBT]?\b.*$/, '')) || clip(text);

export function track(name: string, detail: Detail = {}) {
  if (refused) return;
  const key = `${name}/${detail.item ?? ''}`;
  const times = (counts.get(key) ?? 0) + 1;
  counts.set(key, times);
  if (!/_left$|_passed$|_quiet$/.test(name) && detail.item) last = `${name}: ${detail.item}`;
  const full = { ...context, ...detail, times, at_second: Math.round(performance.now() / 1000) };
  if (!waiting) send(name, full);
  else if (waiting.length < 300) waiting.push([name, full]);
}

export function about(detail: Detail) {
  Object.assign(context, detail);
  if (!waiting) for (const [key, value] of Object.entries(detail)) if (value !== undefined) window.clarity?.('set', key, String(value));
}

export const lastThing = () => clip(last);

export function declined() { refused = true; waiting = []; last = ''; counts.clear(); }

export function allowed() {
  refused = false;
  const held = waiting ?? [];
  waiting = null;
  held.forEach(([name, detail]) => send(name, detail));
  about(context);
}
