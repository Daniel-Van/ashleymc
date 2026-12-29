import { track } from '../lib/track';
import { iconUrl } from './items';
import type { Panel } from './kit';
import { buildEasel } from './easel';
import { GIFTS, PRINT_PRICE, RARE, SECRETS, STICKERS, STICKER_PRICE, giftById, type Slot } from './gifts';
import { DRESSES, EXTRAS, ITEMS, RECIPES, UPGRADES, short, type ItemId, type Life } from './life';
import { drawSketch } from './sketch';
import { play } from './sound';

type Name = Panel | 'bag';
const TITLES: Record<Name, string> = { bag: 'Bag', cook: 'Kitchen', shop: 'Shop', wardrobe: 'Clothes', gifts: 'Gift shop', prints: 'Your prints', easel: 'Easel', visitors: 'Visitor paintings', teleport: 'Teleport' };
const SLOTS: [string, Slot[]][] = [['Magic', ['magic', 'back']], ['Hair', ['hair']], ['Jewelry', ['ears', 'neck', 'wrist']], ['Keychains', ['charm']], ['For the frog', ['frog']]];

export interface Trips { title: string; go(): void }
export interface Print { id: string; title: string; small: string }

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};
const picture = (id: string) => make('img', { src: iconUrl(id), alt: '', width: 34, height: 34, draggable: false });

export function buildUi(life: Life, bar: HTMLElement, panel: HTMLDialogElement, pause: (on: boolean) => void, prints: Print[], trips: () => Trips[]) {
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
      level.style.setProperty('--level', String(life.s.can / life.canSize));
      button.append(level);
    } else if (n > 1) button.append(make('b', { textContent: short(n) }));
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
  const price = (n: number) => make('small', { className: 'coins', textContent: short(n) });
  const press = (label: string, able: boolean, run: () => void, about: string) => {
    const button = make('button', { type: 'button', textContent: label, disabled: !able, onclick: run });
    button.setAttribute('aria-label', `${label} ${about}`);
    button.dataset.key = `${label} ${about}`;
    return button;
  };
  const list = (...rows: HTMLElement[]) => make('ul', {}, ...rows);

  const mark = (name: string, add = '') => make('i', { className: `mark ${add}`, textContent: name });
  const head = (text: string) => make('h3', { textContent: text });
  const bought = (item: string) => { play('coin'); track('house_bought', { item }); };
  const wearing = (id: string) => press(life.on(id) ? 'Take off' : 'Wear', true, () => { life.put(id, !life.on(id)); play('soft'); }, giftById.get(id)!.name);
  const photo = ({ small }: Print) => make('img', { src: small, alt: '', className: 'print', loading: 'lazy', draggable: false });
  const hangers = () => prints.filter(({ id }) => life.s.prints.includes(id)).map((print) => {
    const up = life.s.prints[life.s.print] === print.id;
    return row(print.id, print.title, [], press(up ? 'Hanging' : 'Hang', !up, () => { life.s.print = life.s.prints.indexOf(print.id); life.save(); refresh(); play('soft'); }, print.title), photo(print));
  });

  const PAGES: Record<Name, () => Node[]> = {
    bag: () => {
      const grid = make('div', { className: 'grid' }, ...life.items.map((id) => {
        const cell = make('div', { className: 'cell' }, slot(id, () => { life.hold(id); play('soft'); panel.close(); }), make('small', { textContent: ITEMS[id].name }));
        return cell;
      }));
      const found = SECRETS.filter(({ id }) => life.s.secrets.includes(id));
      return [grid, head(`Secrets ${found.length} of ${SECRETS.length}`), ...(found.length ? [make('ul', { className: 'found' }, ...found.map(({ name }) => make('li', { textContent: name })))] : [])];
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
        const get = (n: number) => press(n > 1 ? `× ${n}` : 'Buy', life.s.coins >= buy! * n, () => { if (life.buy(id, n)) play('coin'); }, name);
        const line = row(id, name, [price(buy!)], get(1));
        line.append(get(10));
        return line;
      });
      const extras = EXTRAS.map(({ id, name, price: cost }) => {
        const mine = life.s.owned.includes(id);
        return row(id, name, mine ? [] : [price(cost)], press(mine ? 'Yours' : 'Buy', !mine && life.s.coins >= cost, () => { if (life.buyExtra(id)) bought(name); }, name), make('i', { className: `extra ${id}` }));
      });
      const boosts = UPGRADES.map(({ id, name, top, says }) => {
        const level = life.level(id);
        const full = level >= top;
        const cost = life.upgradePrice(id);
        return row(id, name, [make('small', { textContent: says(level) }), ...(full ? [] : [price(cost)])], press(full ? 'Full' : 'Upgrade', !full && life.s.coins >= cost, () => { if (life.upgrade(id)) { bought(name); play('pick'); } }, name), mark(String(level), 'level-mark'));
      });
      const goods = life.items.filter((id) => ITEMS[id].sell);
      const crops = goods.filter((id) => ITEMS[id].kind === 'good');
      const sells = goods.map((id) => {
        const { name } = ITEMS[id];
        return row(id, `${name} × ${life.count(id)}`, [price(life.worth(id))], press('Sell', true, () => { if (life.sell(id)) play('coin'); }, name));
      });
      const total = crops.reduce((sum, id) => sum + life.worth(id) * life.count(id), 0);
      const all = crops.length ? [press(`Sell all for ${short(total)}`, true, () => { crops.forEach((id) => life.sell(id, life.count(id))); play('coin'); }, 'ingredients')] : [];
      all.forEach((b) => b.classList.add('wide'));
      return [head('Sell'), ...all, sells.length ? list(...sells) : make('p', { textContent: 'Nothing to sell yet' }), head('Upgrades'), list(...boosts), head('Seeds'), list(...buys, ...extras)];
    },
    gifts: () => {
      const shelves = SLOTS.flatMap(([title, slots]) => {
        const rows = GIFTS.filter((g) => g.price && slots.includes(g.slot)).map(({ id, name, price: cost }) => {
          const mine = life.has(id);
          const line = row(id, name, mine ? [] : [price(cost!)], mine ? wearing(id) : press('Buy', life.s.coins >= cost!, () => { if (life.buyGift(id)) bought(name); }, name));
          if (cost! >= RARE) { line.classList.add('rare'); line.querySelector('span')!.prepend(mark('Rare')); }
          return line;
        });
        return [head(title), list(...rows)];
      });
      const stickers = STICKERS.map(({ id, name }) => {
        const mine = life.s.stickers.includes(id);
        return row(`sticker-${id}`, `${name} sticker`, mine ? [] : [price(STICKER_PRICE)], press(mine ? 'Yours' : 'Buy', !mine && life.s.coins >= STICKER_PRICE, () => { if (life.buySticker(id)) bought(`${name} sticker`); }, name));
      });
      const posters = prints.map((print) => {
        const mine = life.s.prints.includes(print.id);
        return row(print.id, print.title, mine ? [] : [price(PRINT_PRICE)], press(mine ? 'Yours' : 'Buy', !mine && life.s.coins >= PRINT_PRICE, () => { if (life.buyPrint(print.id)) bought(`Print: ${print.title}`); }, print.title), photo(print));
      });
      return [...shelves, head('Stickers'), list(...stickers), head('Prints'), list(...posters)];
    },
    prints: () => (life.s.prints.length ? [list(...hangers())] : [make('p', { textContent: 'Prints are at the gift shop' })]),
    easel: () => buildEasel(life, () => panel.close()),
    visitors: () => [make('ol', { className: 'wall' }, ...life.drawings.map(({ ink }, i) => {
      const image = make('img', { src: drawSketch(ink).toDataURL(), alt: `Visitor painting ${i + 1}` });
      return make('li', {}, image);
    }))],
    teleport: () => [make('div', { className: 'trips' }, ...trips().map(({ title, go }) => {
      const button = make('button', { type: 'button', textContent: title, onclick: () => { panel.close(); go(); } });
      button.dataset.key = title;
      return button;
    }))],
    wardrobe: () => [make('div', { className: 'dresses' }, ...DRESSES.map(({ name, main, shade }, i) => {
      const button = make('button', { type: 'button', onclick: () => { life.wear(i); play('soft'); } }, make('i'), name);
      button.style.setProperty('--main', main);
      button.style.setProperty('--shade', shade);
      button.dataset.key = name;
      button.setAttribute('aria-pressed', String(life.s.dress === i));
      return button;
    })), ...(GIFTS.some(({ id }) => life.has(id)) ? [head('Accessories'), list(...GIFTS.filter(({ id }) => life.has(id)).map(({ id, name }) => row(id, name, [], wearing(id))))] : [])],
  };

  function refresh() { drawBar(); if (open !== 'easel') fill(); }

  function fill() {
    if (!open) return;
    const key = (document.activeElement as HTMLElement | null)?.dataset?.key;
    title.textContent = TITLES[open];
    purse.hidden = !['shop', 'bag', 'gifts'].includes(open);
    purse.textContent = short(life.s.coins);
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
    refresh,
    pick(i: number) { const id = shown()[i]; if (id) { life.hold(id); play('soft'); } },
    turn(by: number) { const all = shown(); life.hold(all[(all.indexOf(life.s.held) + by + all.length) % all.length]); },
  };
}
