import { PUFFS, TOOLS, middle } from './chores';
import type { Crowd } from './crowd';
import type { Life } from './life';
import { DRESSES } from './life';
import { Link } from './link';
import type { Sparks } from './sparks';
import type { Place } from './wire';

interface House {
  crowd: Crowd;
  life: Life;
  sparks: Sparks;
  readonly place: Place;
  tell(text: string): void;
  company(others: number, live: boolean): void;
  // The shared garden has replaced the one she was working in.
  arrived(): void;
}

const DRAWN = { hung: 'It is on the wall', waiting: 'It will hang after a look', soon: 'Wait a minute, then hang another' };

// Everybody who visits shares one house. This keeps the others, the garden and the lamps in step.
export function openHouse(url: string, house: House) {
  const { crowd, life, sparks } = house;
  // Chores she has done that the server has not answered yet, by plot.
  const pending = new Map<string, number>();
  const count = () => house.company(crowd.size, link.open);
  if (!life.s.dressed) life.wear(Math.floor(Math.random() * DRESSES.length));

  const link = new Link(url, {
    drawings: (all) => { if (life.shared) life.shared.drawings = all; },
    drew(how) {
      if (how !== 'soon') { life.s.sketch = ''; life.save(); }
      house.tell(DRAWN[how]);
    },
    arrive(visitors, plots, lit, drawings) {
      pending.clear();
      house.arrived();
      crowd.fill(visitors);
      life.shared = {
        plots, lit, drawings, aged: performance.now(),
        hang: (ink) => link.draw(ink),
        ready: () => link.open,
        flip: (lamp, on) => link.lamp(lamp, on),
        send(cell, chore, crop, boost) { pending.set(cell, (pending.get(cell) ?? 0) + 1); link.tend(cell, chore, crop, boost); },
      };
      count();
    },
    join(visitor) { crowd.add(visitor); count(); },
    leave(id) { crowd.remove(id); count(); },
    move: (id, at) => crowd.get(id)?.hear(at, performance.now() / 1000),
    style(id, style) { const guest = crowd.get(id); if (guest) guest.style = style; },
    emote(id, what) {
      const guest = crowd.get(id);
      if (!guest) return;
      guest.said = { what, t: 0 };
      if (what === 'heart' && crowd.in(house.place).includes(guest)) sparks.burst('heart', guest.x, guest.y - 40, 4);
    },
    lamp(id, on) { const { shared } = life; if (shared) shared.lit = [...shared.lit.filter((l) => l !== id), ...(on ? [id] : [])]; },
    tend({ by, ok, cell, chore, crop, plot }, mine) {
      life.tickShared();
      const waiting = (pending.get(cell) ?? 0) - (mine ? 1 : 0);
      if (mine) pending.set(cell, waiting);
      if (life.shared && waiting <= 0) { if (plot) life.shared.plots[cell] = plot; else delete life.shared.plots[cell]; }
      if (!ok) { life.undo(chore, crop, cell); house.tell('Someone got there first'); return; }
      const guest = mine ? null : crowd.get(by);
      if (!guest) return;
      guest.swing = { t: 0, tool: TOOLS[chore] ?? '', dir: guest.dir };
      if (house.place === 'garden') sparks.burst(PUFFS[chore], ...middle(cell), 5);
    },
    alone() { crowd.clear(); life.shared = null; count(); },
  });
  return link;
}
