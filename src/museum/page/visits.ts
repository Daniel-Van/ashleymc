import { about, lastThing, plain, track, watched } from '../../lib/track';
import type { Life } from '../life';
import type { Place } from '../wire';

const PLACE_NAMES: Record<Place, string> = {
  garden: 'garden', inside: 'house', shop: 'gift shop', farm: 'private farm', cafe: 'cafe', dock: 'crate room', gallery: 'my gallery',
};

export const secondsFrom = (at: number) => Math.round((watched() - at) / 1000);

export function buildVisits() {
  let acts = 0;
  let offered = { item: '', at: 0, used: false };
  const room = { name: '', at: watched() };
  let goalSince = watched();

  const passed = () => {
    if (offered.item && !offered.used && watched() - offered.at > 1500) track('house_passed', { item: offered.item, seconds: secondsFrom(offered.at) });
    offered = { item: '', at: 0, used: false };
  };
  const leaveRoom = () => {
    if (room.name) track('house_place_left', { item: room.name, seconds: secondsFrom(room.at) });
    room.at = watched();
  };
  const aim = (goal: string | undefined) => (goal ? plain(goal) : 'none');
  addEventListener('refused', () => track('house_refused', { item: offered.item || lastThing() }));

  return {
    get offered() { return offered.item; },
    offer(label: string | null) {
      passed();
      if (label) offered = { item: plain(label), at: watched(), used: false };
    },
    used() { offered.used = true; },
    did(what: string) { acts++; offered.used = true; track('house_did', { item: plain(what) }); },
    emoted() { acts++; },
    enter(place: Place) {
      leaveRoom();
      room.name = PLACE_NAMES[place];
      about({ place: room.name });
      track('house_place', { item: room.name });
    },
    start(place: Place, goal: string | undefined) {
      about({ place: PLACE_NAMES[place], goal: aim(goal) });
      room.name = PLACE_NAMES[place];
    },
    goalDone(done: string | undefined, next: string | undefined) {
      if (done) track('house_goal_done', { item: plain(done), seconds: secondsFrom(goalSince) });
      if (!next) track('house_goals_done');
      goalSince = watched();
      about({ goal: aim(next) });
    },
    watchLeaving(life: Life, seen: () => number) {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) { room.at = watched(); return; }
        leaveRoom();
        track('house_left', {
          item: lastThing(), day: life.s.day, coins: Math.round(life.s.coins), seen: seen(),
          crates: life.cards.s.opened, actions: acts, goal_seconds: secondsFrom(goalSince),
        });
      });
    },
  };
}
