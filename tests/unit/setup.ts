import { beforeEach, vi } from 'vitest';

const kept = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => kept.get(key) ?? null,
  setItem: (key: string, value: string) => { kept.set(key, value); },
  removeItem: (key: string) => { kept.delete(key); },
  clear: () => kept.clear(),
});
beforeEach(() => kept.clear());

const canvas = () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }), toDataURL: () => '' });
vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {} }));
vi.stubGlobal('document', { createElement: canvas });
