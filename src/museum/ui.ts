import { track } from '../lib/track';
import { LOTS, ROLES, STARTERS, TOP_CROP, TOP_FROG, TOP_RANK, barsAt, goldAt, prizeAt, speedAt } from './farm';
import { TIERS, type Fusing } from './cards';
import { type CropId } from './garden';
import { iconUrl } from './items';
import { drawArtist, drawCritter } from './critters';
import { CALM, type Panel } from './kit';
import { buildEasel } from './easel';
import { GRANDEST } from './prints';
import { GIFTS, RARE, SECRETS, STICKERS, STICKER_PRICE, giftById, type Slot } from './gifts';
import { DRESSES, DRINKS, EXTRAS, ITEMS, RECIPES, TREATS, UPGRADES, WELCOME, short, type ItemId, type Life } from './life';
import { drawSketch } from './sketch';
import { play } from './sound';
import { drawFrogWear, drawWear } from './wear';

type Name = Panel | 'bag';
const TITLES: Record<Name, string> = { bag: 'Bag', cook: 'Kitchen', shop: 'Shop', wardrobe: 'Closet', gifts: 'Gift shop', prints: 'Your prints', easel: 'Easel', visitors: 'Visitor paintings', teleport: 'Teleport', farm: 'Farm', order: 'Orders', cafe: 'Café menu', fuse: 'Fuse three', gallery: 'My gallery', welcome: 'Welcome gift' };
const SLOTS: [string, Slot[]][] = [['Magic', ['magic', 'back']], ['Free gift', ['hand']], ['Hair', ['hair']], ['Jewelry', ['ears', 'neck', 'wrist']], ['Keychains', ['charm']], ['For the frog', ['frog']]];

export interface Trips { title: string; art: string; go(): void }
export interface Print { id: string; title: string; small: string }

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};
const RACKS: [string, Slot[]][] = [['Hair', ['hair']], ['Earrings', ['ears']], ['Necklaces', ['neck']], ['Bracelets', ['wrist']], ['Keychains', ['charm']], ['In hand', ['hand']], ['Magic', ['back', 'magic']], ['Frog', ['frog']]];
const picture = (id: string) => make('img', { src: iconUrl(id), alt: '', width: 34, height: 34, draggable: false });

export function buildUi(life: Life, bar: HTMLElement, panel: HTMLDialogElement, pause: (on: boolean) => void, prints: Print[], trips: () => Trips[], fuse: (sets: Fusing[]) => void, opened: () => void) {
  let open: Name | null = null;
  const tab: Partial<Record<Name, string>> = {};
  let bulk = 1;
  let sure: ItemId | null = null;
  const body = panel.querySelector<HTMLElement>('.body')!;
  const title = panel.querySelector('h2')!;
  const purse = panel.querySelector<HTMLElement>('.purse')!;
  const touch = matchMedia('(pointer: coarse)').matches;
  const room = () => (innerWidth < 370 ? 4 : innerWidth < 640 ? 5 : 8);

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
    const bag = make('button', { type: 'button', className: 'slot bag', onclick: () => show('bag') }, picture('bag'), 'Bag');
    if (!touch) bag.append(make('kbd', { textContent: 'B' }));
    bar.replaceChildren(...shown().map((id) => slot(id, () => { life.hold(id); play('soft'); })), bag);
  }

  const row = (id: string, name: string, side: (Node | string)[], button?: HTMLButtonElement, art: Node = picture(id)) =>
    make('li', {}, art, make('span', {}, name, ...side), ...(button ? [button] : []));
  const price = (n: number) => make('small', { className: 'coins', textContent: n ? short(n) : 'Free' });
  const press = (label: string, able: boolean, run: () => void, about: string) => {
    const button = make('button', { type: 'button', textContent: label, disabled: !able, onclick: run });
    button.setAttribute('aria-label', `${label} ${about}`);
    button.dataset.key = `${label} ${about}`;
    return button;
  };
  const costs = (cost: number, button: HTMLButtonElement) => { button.dataset.cost = String(cost); return button; };
  const badge = (id: string, level: number) => make('i', { className: 'badge' }, picture(id), ...(level ? [make('b', { textContent: String(level) })] : []));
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

  const tabs = (page: Name, names: string[]) => {
    const now = (tab[page] ??= names[0]);
    const bar = make('div', { className: 'tabs' }, ...names.map((name) => {
      const button = make('button', { type: 'button', textContent: name, onclick: () => { tab[page] = name; sure = null; fill(); body.scrollTop = 0; play('page'); } });
      button.setAttribute('aria-pressed', String(name === now));
      button.dataset.key = `tab ${name}`;
      return button;
    }));
    return [now, bar] as const;
  };
  const amounts = () => {
    const bar = make('div', { className: 'tabs small' }, ...[1, 3, Infinity].map((n) => {
      const button = make('button', { type: 'button', textContent: n === Infinity ? 'Max' : `× ${n}`, onclick: () => { bulk = n; fill(); play('soft'); } });
      button.setAttribute('aria-pressed', String(bulk === n));
      button.dataset.key = `amount ${n}`;
      return button;
    }));
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Levels at a time');
    return bar;
  };
  interface Ladder { art: string; name: string; level: number; top: number; first: string; next: string; cost(level: number): number; says(level: number): string; buy(): boolean; sound: Parameters<typeof play>[0] }
  const ladder = ({ art, name, level, top, first, next, cost, says, buy, sound }: Ladder) => {
    if (level >= top) return row(art, name, [make('small', { textContent: says(level) })], press('Full', false, () => {}, name), badge(art, level));
    let n = 1;
    let total = cost(level);
    while (n < bulk && level + n < top && (bulk < Infinity || total + cost(level + n) <= life.s.coins)) total += cost(level + n++);
    const button = press(n > 1 ? `× ${n}` : level ? next : first, life.s.coins >= total, () => {
      let got = 0;
      while (got < n && buy()) got++;
      if (got) { bought(name); play(sound); }
    }, name);
    button.setAttribute('aria-label', `${level ? next : first} ${name}${n > 1 ? ` × ${n}` : ''}`);
    button.dataset.key = `ladder ${name}`;
    return row(art, name, [make('small', { textContent: level ? `${says(level)} → ${says(level + n)}` : says(1) }), price(total)], costs(total, button), badge(art, level));
  };

  const upgrades = () => UPGRADES.map(({ id, name, top, says, gives }) => {
    const level = life.level(id);
    const line = ladder({ art: id === 'can' ? 'big-can' : id, name, level: level || 0, top, first: 'Upgrade', next: 'Upgrade', cost: (k) => life.upgradePrice(id, k), says: gives, buy: () => life.upgrade(id), sound: 'pick' });
    const note = line.querySelector('small')!;
    note.textContent = level >= top ? `${says} ${gives(level)}` : `${says} ${gives(level)} → ${note.textContent!.split(' → ').at(-1)}`;
    return line;
  });
  const unlock = () => {
    const crop = life.farm.nextCrop;
    if (!crop) return [];
    const { name } = ITEMS[crop];
    const cost = life.farm.cropPrice(crop);
    const about = make('small', { textContent: `Grows in ${life.grows(crop)}, sells for ${short(life.worth(crop))}` });
    return [row(crop, name, [about, price(cost)], costs(cost, press('Unlock', life.s.coins >= cost, () => { if (life.farm.raise(crop)) { bought(`Unlock ${name}`); play('jackpot'); } }, name)))];
  };
  const speed = (n: number) => (n < 1 ? `${+(n * 60).toFixed(0)} a minute` : `${+n.toFixed(1)} a second`);

  const glass = make('canvas', { width: 60, height: 74 });
  glass.setAttribute('aria-hidden', 'true');
  let looking = 0;
  function look() {
    cancelAnimationFrame(looking);
    const c = glass.getContext('2d')!;
    const step = (now: number) => {
      const t = CALM.matches ? 1 : now / 1000;
      const { on, dress } = life.s;
      c.clearRect(0, 0, 60, 74);
      c.save(); c.translate(24, 68);
      drawWear(c, on, 'down', 0, 42, t, 'back');
      drawArtist(c, 0, 0, 'down', 0, t % 4.1 < 0.13, DRESSES[dress] ?? DRESSES[0]);
      drawWear(c, on, 'down', 0, 42, t, 'front');
      c.translate(24, 2);
      drawCritter(c, on.includes('goldfrog') ? 'goldfrog' : 'frog', 0, 0, 'down', 0, 0, (t + 1) % 3.4 < 0.13);
      drawFrogWear(c, on, 0, -20);
      c.restore();
      if (open === 'wardrobe' && !CALM.matches) looking = requestAnimationFrame(step);
    };
    looking = requestAnimationFrame(step);
  }

  const PAGES: Record<Name, () => Node[]> = {
    bag: () => {
      const [now, ways] = tabs('bag', ['Hold', 'Throw away']);
      if (now === 'Throw away') {
        const loose = life.items.filter((id) => ITEMS[id].kind !== 'tool');
        const toss = (id: ItemId, n: number) => { if (life.take(id, n)) { play('soft'); track('house_thrown', { item: ITEMS[id].name, count: n }); } };
        return [ways, loose.length ? list(...loose.map((id) => {
          const { name } = ITEMS[id];
          const n = life.count(id);
          const all = press('All', true, () => { if (sure !== id) { sure = id; fill(); play('page'); return; } sure = null; toss(id, n); }, name);
          if (sure === id) { all.textContent = 'Sure?'; all.setAttribute('aria-label', `Sure? All ${name}`); all.classList.add('sure'); }
          const line = row(id, `${name} × ${short(n)}`, [], press('One', true, () => { sure = null; toss(id, 1); }, name));
          line.append(all);
          return line;
        })) : make('p', { textContent: 'Nothing to throw away' })];
      }
      const grid = make('div', { className: 'grid' }, ...life.items.map((id) => {
        const cell = make('div', { className: 'cell' }, slot(id, () => { life.hold(id); play('soft'); panel.close(); }), make('small', { textContent: ITEMS[id].name }));
        return cell;
      }));
      const found = SECRETS.filter(({ id }) => life.s.secrets.includes(id));
      return [ways, grid, head(`Secrets ${found.length} of ${SECRETS.length}`), ...(found.length ? [make('ul', { className: 'found' }, ...found.map(({ name }) => make('li', { textContent: name })))] : [])];
    },
    cook: () => [list(...RECIPES.map(({ makes, needs }) => {
      const parts = Object.entries(needs).map(([id, n]) => {
        const have = life.count(id as ItemId);
        const part = make('small', { className: have >= n! ? 'have' : 'lack' }, picture(id), `${Math.min(have, n!)}/${n}`);
        part.setAttribute('aria-label', `${ITEMS[id as ItemId].name}, ${have} of ${n}`);
        return part;
      });
      const { name } = ITEMS[makes];
      return row(makes, name, [make('div', { className: 'parts' }, ...parts)], press('Cook', life.canCook(needs), () => { if (life.cook(makes)) { play('cook'); track('house_cooked', { item: name }); } }, name));
    }))],
    shop: () => {
      const buys = life.farm.crops.map((crop): ItemId => `${crop}-seed`).map((id) => {
        const { name, buy } = ITEMS[id];
        const get = (n: number) => press(n > 1 ? `× ${n}` : 'Buy', life.s.coins >= buy! * n, () => { if (life.buy(id, n)) play('coin'); }, name);
        const line = row(id, name, [make('small', { textContent: `Grows in ${life.grows(id.replace('-seed', '') as CropId)}` }), price(buy!)], costs(buy!, get(1)));
        line.append(costs(buy! * 10, get(10)));
        return line;
      });
      const extras = EXTRAS.map(({ id, name, price: cost }) => {
        const mine = life.s.owned.includes(id);
        return row(id, name, mine ? [] : [price(cost)], press(mine ? 'Yours' : 'Buy', !mine && life.s.coins >= cost, () => { if (life.buyExtra(id)) bought(name); }, name));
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
      const [now, bar] = tabs('shop', ['Sell', 'Seeds', 'Upgrades']);
      if (now === 'Upgrades') return [bar, amounts(), list(...upgrades())];
      if (now === 'Seeds') return [bar, list(...buys, ...unlock(), ...extras)];
      return [bar, ...all, sells.length ? list(...sells) : make('p', { textContent: 'Nothing to sell yet' })];
    },
    gifts: () => {
      const shelves = SLOTS.flatMap(([title, slots]) => {
        const rows = GIFTS.filter((g) => g.price !== undefined && slots.includes(g.slot)).map(({ id, name, price: cost }) => {
          const mine = life.has(id);
          const line = row(id, name, mine ? [] : [price(cost!)], mine ? wearing(id) : costs(cost!, press(cost ? 'Buy' : 'Take', life.s.coins >= cost!, () => { if (life.buyGift(id)) bought(name); }, name)));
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
        const cost = life.printPrice(print.id);
        return row(print.id, print.title, mine ? [] : [price(cost)], mine ? press('Yours', false, () => {}, print.title) : costs(cost, press('Buy', life.s.coins >= cost, () => { if (life.buyPrint(print.id)) bought(`Print: ${print.title}`); }, print.title)), photo(print));
      });
      return [...shelves, head('Stickers'), list(...stickers), head('Prints'), list(...posters)];
    },
    prints: () => (life.s.prints.length ? [list(...hangers())] : [make('p', { textContent: 'Prints are at the gift shop' })]),
    gallery: () => {
      const minute = (n: number) => short(Math.round(n * 60));
      return [make('p', { textContent: `Earning ${minute(life.galleryPay)} a minute` }), list(...prints.map((print) => {
        const { id, title } = print;
        const grade = life.grade(id);
        if (grade >= GRANDEST) return row(id, title, [make('small', { textContent: `Level ${grade}, ${minute(life.printPay(id))} a minute` })], press('Full', false, () => {}, title), photo(print));
        const cost = grade ? life.liftPrice(id) : life.printPrice(id);
        const says = grade ? `Level ${grade}, ${minute(life.printPay(id))} → ${minute(life.printPay(id, grade + 1))} a minute` : `Earns ${minute(life.printPay(id, 1))} a minute`;
        return row(id, title, [make('small', { textContent: says }), price(cost)], costs(cost, press(grade ? 'Upgrade' : 'Buy', life.s.coins >= cost, () => {
          if (!(grade ? life.lift(id) : life.buyPrint(id))) return;
          bought(`${grade ? 'Upgrade' : 'Print'}: ${title}`);
          play(grade ? 'secret' : 'jackpot');
        }, title)), photo(print));
      }))];
    },
    welcome: () => {
      const gifts: [string, string][] = [['gold', `${short(WELCOME.coins)} gold`], ['bar', `${WELCOME.bars} gold bars`], ...STARTERS.map((role): [string, string] => [`frog-${role}`, ROLES.find(({ id }) => id === role)!.name]), ['strawberry', 'A field to pick'], ['carrot-seed', '60 seeds']];
      const take = make('button', { type: 'button', className: 'wide', textContent: 'Take it all', onclick: () => panel.close() });
      return [make('ul', { className: 'gift' }, ...gifts.map(([id, name], i) => {
        const tile = make('li', {}, picture(id), name);
        tile.style.setProperty('--i', String(i));
        if (!CALM.matches) setTimeout(() => open === 'welcome' && play(i ? 'pick' : 'jackpot'), 250 + i * 220);
        return tile;
      })), take];
    },
    easel: () => buildEasel(life, () => panel.close()),
    visitors: () => [make('ol', { className: 'wall' }, ...life.drawings.map(({ ink }, i) => {
      const image = make('img', { src: drawSketch(ink).toDataURL(), alt: `Visitor painting ${i + 1}` });
      return make('li', {}, image);
    }))],
    farm: () => {
      const { farm } = life;
      const [now, bar] = tabs('farm', ['Crops', 'Frogs', 'Upgrades']);
      const meter = make('progress', { max: farm.nextRank, value: farm.s.picked });
      meter.setAttribute('aria-label', `${farm.s.picked} of ${farm.nextRank} points`);
      const highest = farm.s.rank >= TOP_RANK;
      const { rank } = farm.s;
      const prize = barsAt(rank);
      const standing = row('level', `Farm level ${rank + 1}`, [
        make('small', { textContent: `Gold ×${goldAt(rank).toFixed(2)}, speed ×${speedAt(rank).toFixed(2)}` }),
        ...(highest ? [] : [meter, make('small', { textContent: `Next: ${short(prizeAt(rank))} gold, ${prize} gold bar${prize > 1 ? 's' : ''}` })]),
      ]);
      if (now === 'Upgrades') return [bar, list(standing), amounts(), list(...upgrades())];
      if (now === 'Frogs') return [bar, list(standing), amounts(), list(...ROLES.map(({ id, name, does, idle }) => ladder({
        art: `frog-${id}`, name, level: farm.level(id), top: TOP_FROG, first: 'Hire', next: 'Train', cost: (k) => farm.frogPrice(id, k),
        says: (n) => (farm.level(id) ? `${n === farm.level(id) ? `${does} ` : ''}${speed(farm.pace(id, n))}` : idle), buy: () => farm.hire(id), sound: 'hire',
      })))];
      const seeds = farm.crops.map((crop) => {
        const { name } = ITEMS[`${crop}-seed`];
        const button = make('button', { type: 'button', className: 'slot', title: name, onclick: () => { farm.choose(crop); play('soft'); } }, picture(crop), make('b', { textContent: short(ITEMS[`${crop}-seed`].buy!) }));
        button.setAttribute('aria-label', name);
        button.setAttribute('aria-pressed', String(farm.s.seed === crop));
        button.dataset.key = `seed ${crop}`;
        return button;
      });
      const land = farm.full ? press('Full', false, () => {}, 'land') : costs(farm.landPrice(), press('Buy', life.s.coins >= farm.landPrice(), () => { if (farm.buyLand()) { bought('Land'); play('jackpot'); } }, 'land'));
      return [
        bar,
        list(standing, row('land', `Land ${farm.s.lots.length} of ${LOTS.length}`, farm.full ? [] : [price(farm.landPrice())], land)),
        head('Planter frog plants'), make('div', { className: 'seeds' }, ...seeds), head('Crops'), amounts(),
        list(...unlock(), ...[...farm.crops].reverse().map((crop) => ladder({
          art: crop, name: ITEMS[crop].name, level: farm.cropLevel(crop), top: TOP_CROP, first: 'Unlock', next: 'Upgrade', cost: (k) => farm.cropPrice(crop, k),
          says: (n) => `${n === farm.cropLevel(crop) ? 'Sells for ' : ''}${short(life.worth(crop, n))}`, buy: () => farm.raise(crop), sound: 'pick',
        }))),
      ];
    },
    cafe: () => {
      const menu = (ids: readonly ItemId[]) => list(...ids.map((id) => {
        const { name, buy } = ITEMS[id];
        return row(id, name, [price(buy!)], costs(buy!, press('Buy', life.s.coins >= buy!, () => { if (life.buy(id)) { life.finish('cafe'); life.hold(id); bought(name); play('fill'); } }, name)));
      }));
      return [head('Drinks'), menu(DRINKS), head('Treats'), menu(TREATS)];
    },
    fuse: () => {
      const { threes } = life.cards;
      if (!threes.length) return [make('p', { textContent: 'You need three of the same card' })];
      const { sets } = life.cards;
      const all = sets.reduce((sum, { times }) => sum + times, 0);
      const every = all > 1 ? [head('One spin for everything'), list(row('fuse-all', `${all} sets of three`, [make('small', { textContent: `1 in 5 to win ${all} better cards, or lose ${all * 2}` })], press('Fuse all', true, () => { panel.close(); fuse(sets); }, `${all} sets`), photo(prints.find(({ id }) => id === sets[0].piece)!))), head('One at a time')] : [];
      return [...every, list(...threes.map(({ piece, tier, n }) => {
        const print = prints.find(({ id }) => id === piece)!;
        const about = `${TIERS[tier]} ${print.title}`;
        return row(piece, print.title, [make('small', { textContent: `${TIERS[tier]} × ${n}` }), make('small', { textContent: `1 in 5 to win ${TIERS[tier + 1]}, or lose two` })], press('Spin', true, () => { panel.close(); fuse([{ piece, tier, times: 1 }]); }, about), photo(print));
      }))];
    },
    order: () => {
      const { farm } = life;
      const { crop, n, pay } = farm.order;
      const button = press('Fill', farm.ready >= n, () => { const coins = farm.fillOrder(); if (coins) { play('gold'); track('house_order', { item: crop }); } }, ITEMS[crop].name);
      const other = make('button', { type: 'button', className: 'wide', textContent: 'Different order', onclick: () => { farm.swapOrder(); play('page'); } });
      return [list(row(crop, `${n} ${ITEMS[crop].name.toLowerCase()}`, [make('small', { textContent: `${short(Math.min(n, farm.ready))} of ${n} ready` }), price(pay)], button)), other];
    },
    teleport: () => [make('div', { className: 'trips' }, ...trips().map(({ title, art, go }) => {
      const button = make('button', { type: 'button', onclick: () => { panel.close(); go(); } }, picture(art), title);
      button.dataset.key = title;
      return button;
    }))],
    wardrobe: () => {
      look();
      const dresses = DRESSES.map(({ name, main, shade }, i) => {
        const button = make('button', { type: 'button', onclick: () => { life.wear(i); play('soft'); } }, make('i'), name);
        button.style.setProperty('--main', main);
        button.style.setProperty('--shade', shade);
        button.dataset.key = name;
        button.setAttribute('aria-pressed', String(life.s.dress === i));
        return button;
      });
      const racks = RACKS.flatMap(([title, slots]) => {
        const mine = GIFTS.filter((g) => life.has(g.id) && slots.includes(g.slot));
        if (!mine.length) return [];
        return [head(title), make('div', { className: 'seeds' }, ...mine.map(({ id, name }) => {
          const button = make('button', { type: 'button', className: 'slot', title: name, onclick: () => { life.put(id, !life.on(id)); play('pick'); } }, picture(id));
          button.setAttribute('aria-label', name);
          button.setAttribute('aria-pressed', String(life.on(id)));
          button.dataset.key = `wear ${id}`;
          return button;
        }))];
      });
      const shuffle = make('button', { type: 'button', className: 'wide', textContent: 'Surprise me', onclick: () => {
        const one = <V>(from: V[]) => from[Math.floor(Math.random() * from.length)];
        for (const id of [...life.s.on]) life.put(id, false);
        for (const [, slots] of RACKS) for (const slot of slots) { const pick = one([undefined, ...GIFTS.filter((g) => life.has(g.id) && g.slot === slot)]); if (pick) life.put(pick.id, true); }
        life.wear(one(DRESSES.map((_, i) => i).filter((i) => i !== life.s.dress)));
        play('secret');
      } });
      shuffle.dataset.key = 'surprise';
      return [make('div', { className: 'closet' }, make('div', { className: 'fit' }, glass, shuffle), make('div', {}, make('div', { className: 'dresses' }, ...dresses), ...racks))];
    },
  };

  function refresh() { drawBar(); if (open !== 'easel' && open !== 'welcome') fill(); }

  function fill() {
    if (!open) return;
    const key = (document.activeElement as HTMLElement | null)?.dataset?.key;
    title.textContent = open === 'farm' ? `${TITLES.farm} ${Math.floor(life.farm.done * 100)}%` : TITLES[open];
    purse.hidden = !['shop', 'bag', 'gifts', 'farm', 'order', 'cafe', 'gallery'].includes(open);
    purse.textContent = short(life.s.coins);
    const top = body.scrollTop;
    body.replaceChildren(...PAGES[open]());
    body.scrollTop = top;
    if (key) [...body.querySelectorAll<HTMLElement>('[data-key]')].find((el) => el.dataset.key === key)?.focus();
  }

  // Frogs keep earning while a panel is open, so only the numbers move and no button is swapped mid-tap.
  function trickle() {
    if (!open) return;
    purse.textContent = short(life.s.coins);
    for (const button of body.querySelectorAll<HTMLButtonElement>('[data-cost]')) button.disabled = life.s.coins < Number(button.dataset.cost);
  }

  function show(name: Name) {
    open = name;
    sure = null;
    delete tab.bag;
    pause(true);
    fill();
    body.scrollTop = 0;
    if (!panel.open) panel.showModal();
    play(name === 'bag' ? 'soft' : 'door');
    track('house_opened', { item: name });
  }

  panel.addEventListener('close', () => { const last = open; open = null; pause(false); if (last === 'welcome') opened(); });
  panel.addEventListener('click', (e) => e.target === panel && panel.close());
  panel.querySelector('.close')!.addEventListener('click', () => panel.close());
  addEventListener('resize', drawBar);

  return {
    show,
    refresh,
    trickle,
    pick(i: number) { const id = shown()[i]; if (id) { life.hold(id); play('soft'); } },
    turn(by: number) { const all = shown(); life.hold(all[(all.indexOf(life.s.held) + by + all.length) % all.length]); },
  };
}
