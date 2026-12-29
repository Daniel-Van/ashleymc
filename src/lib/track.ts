type Detail = Record<string, string | number | undefined>;
declare global {
  interface Window { gtag?: (...args: unknown[]) => void; clarity?: (...args: unknown[]) => void }
}

export function track(name: string, detail: Detail = {}) {
  window.gtag?.('event', name, detail);
  window.clarity?.('event', name);
}

export const clip = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim().slice(0, 90);
