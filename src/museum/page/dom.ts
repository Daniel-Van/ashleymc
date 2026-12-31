import { iconUrl } from '../items';

export const $ = <E extends HTMLElement>(q: string) => document.querySelector<E>(q)!;

export const make = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}): HTMLElementTagNameMap[K] =>
  Object.assign(document.createElement(tag), props);

export const picture = (iconId: string, size: number, alt = '') =>
  Object.assign(document.createElement('img'), { src: iconUrl(iconId), alt, width: size, height: size });

export const buttonIcon = (iconId: string, size: number) => Object.assign(picture(iconId, size), { draggable: false });

export const key = (text: string) => make('kbd', { textContent: text });
