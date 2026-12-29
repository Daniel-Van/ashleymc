import { track } from '../lib/track';
import { iconUrl } from './items';
import type { Panel } from './kit';
import { DRESSES, EXTRAS, ITEMS, RECIPES, type ItemId, type Life } from './life';
import { play } from './sound';

type Name = Panel | 'bag';
const TITLES: Record<Name, string> = { bag: 'Bag', cook: 'Kitchen', shop: 'Shop', wardrobe: 'Dresses' };

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};
const picture = (id: string) => make('img', { src: iconUrl(id), alt: '', width: 34, height: 34, draggable: false });

export function buildUi(life: Life, bar: HTMLElement, panel: HTMLDialogElement, pause: (on: boolean) => void) {
  let open: Name | null = null;
  const body = panel.querySelector<HTMLElement>('.body')!;
  const title = panel.querySelector('h2')!;
  const purse = panel.querySelector<HTMLElement>('.purse')!;
  const touch = matchMedia('(pointer: coarse)').matches;
  const room = () => (innerWidth < 640 ? 5 : 8);

  const slot = (id: ItemId, pick: () => void) => {
    const n = life.count(id);
    const name = ITEMS[id].name;
    const button = make('button', { type: 'button', className: 'slot', title: name, onclick: pick }, picture(id));
    button.setAttribute('aria-label', n > 1 ? `${name}, ${n}` : name);
    button.setAttribute('aria-pressed', String(life.s.held === id));
    if (id === 'can') {
      const level = make('i', { className: 'level' });
      level.style.setProperty('--level', String(life.s.can / 12));
      button.append(level);
    } else if (n > 1) button.append(make('b', { textContent: String(n) }));
    return button;
  };

  const shown = () => {
    const all = life.items;
    const first = all.slice(0, room());
    if (!first.includes(life.s.held)) first[first.length - 1] = life.s.held;
    return first;
  };

  function drawBar() {
    const bag = make('button', { type: 'button', className: 'slot bag', onclick: () => show('bag') }, 'Bag');
    if (!touch) bag.append(make('kbd', { textContent: 'B' }));
    bar.replaceChildren(...shown().map((id) => slot(id, () => { life.hold(id); play('soft'); })), bag);
  }

  const row = (id: string, name: string, side: (Node | string)[], button?: HTMLButtonElement, art: Node = picture(id)) =>
    make('li', {}, art, make('span', {}, name, ...side), ...(button ? [button] : []));
  const price = (n: number) => make('small', { className: 'coins', textContent: String(n) });
  const press = (label: string, able: boolean, run: () => void, about: string) => {
    const button = make('button', { type: 'button', textContent: label, disabled: !able, onclick: run });
    button.setAttribute('aria-label', `${label} ${about}`);
    button.dataset.key = `${label} ${about}`;
    return button;
  };
  const list = (...rows: HTMLElement[]) => make('ul', {}, ...rows);

  const PAGES: Record<Name, () => Node[]> = {
    bag: () => {
      const grid = make('div', { className: 'grid' }, ...life.items.map((id) => {
        const cell = make('div', { className: 'cell' }, slot(id, () => { life.hold(id); play('soft'); panel.close(); }), make('small', { textContent: ITEMS[id].name }));
        return cell;
      }));
      return [grid];
    },
    cook: () => [list(...RECIPES.map(({ makes, needs }) => {
      const parts = Object.entries(needs).map(([id, n]) => {
        const have = life.count(id as ItemId);
        const part = make('small', { className: have >= n! ? 'have' : 'lack' }, picture(id), `${Math.min(have, n!)}/${n}`);
        part.setAttribute('aria-label', `${ITEMS[id as ItemId].name}, ${have} of ${n}`);
        return part;
      });
      const { name } = ITEMS[makes];
      return row(makes, name, [make('div', { className: 'parts' }, ...parts)], press('Cook', life.canCook(needs), () => { if (life.cook(makes)) { play('cook'); track('house_cooked', { dish: name }); } }, name));
    }))],
    shop: () => {
      const buys = (Object.keys(ITEMS) as ItemId[]).filter((id) => ITEMS[id].buy).map((id) => {
        const { name, buy } = ITEMS[id];
        return row(id, name, [price(buy!)], press('Buy', life.s.coins >= buy!, () => { if (life.buy(id)) play('coin'); }, name));
      });
      const extras = EXTRAS.map(({ id, name, price: cost }) => {
        const mine = life.s.owned.includes(id);
        return row(id, name, mine ? [] : [price(cost)], press(mine ? 'Yours' : 'Buy', !mine && life.s.coins >= cost, () => { if (life.buyExtra(id)) { play('coin'); track('house_bought', { item: name }); } }, name), make('i', { className: `extra ${id}` }));
      });
      const sells = life.items.filter((id) => ITEMS[id].sell).map((id) => {
        const { name, sell } = ITEMS[id];
        return row(id, `${name} × ${life.count(id)}`, [price(sell!)], press('Sell', true, () => { if (life.sell(id)) play('coin'); }, name));
      });
      return [make('h3', { textContent: 'Buy' }), list(...buys, ...extras), make('h3', { textContent: 'Sell' }), sells.length ? list(...sells) : make('p', { textContent: 'Nothing to sell yet' })];
    },
    wardrobe: () => [make('div', { className: 'dresses' }, ...DRESSES.map(({ name, main, shade }, i) => {
      const button = make('button', { type: 'button', onclick: () => { life.wear(i); play('soft'); } }, make('i'), name);
      button.style.setProperty('--main', main);
      button.style.setProperty('--shade', shade);
      button.dataset.key = name;
      button.setAttribute('aria-pressed', String(life.s.dress === i));
      return button;
    }))],
  };

  function fill() {
    if (!open) return;
    const key = (document.activeElement as HTMLElement | null)?.dataset?.key;
    title.textContent = TITLES[open];
    purse.hidden = open !== 'shop' && open !== 'bag';
    purse.textContent = String(life.s.coins);
    const top = body.scrollTop;
    body.replaceChildren(...PAGES[open]());
    body.scrollTop = top;
    if (key) [...body.querySelectorAll<HTMLElement>('[data-key]')].find((el) => el.dataset.key === key)?.focus();
  }

  function show(name: Name) {
    open = name;
    pause(true);
    fill();
    body.scrollTop = 0;
    if (!panel.open) panel.showModal();
    play(name === 'bag' ? 'soft' : 'door');
    track('house_opened', { panel: name });
  }

  panel.addEventListener('close', () => { open = null; pause(false); });
  panel.addEventListener('click', (e) => e.target === panel && panel.close());
  panel.querySelector('.close')!.addEventListener('click', () => panel.close());
  addEventListener('resize', drawBar);

  return {
    show,
    refresh() { drawBar(); fill(); },
    pick(i: number) { const id = shown()[i]; if (id) { life.hold(id); play('soft'); } },
    turn(by: number) { const all = shown(); life.hold(all[(all.indexOf(life.s.held) + by + all.length) % all.length]); },
  };
}
