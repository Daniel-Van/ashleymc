import { SEATS } from '../../server/src/lobby.ts';

const TRIES = 2;
export interface Crowd { people: number; seated: number; houses: number; open: number; floors: number; steps: number; full: number }

// Tracks how many houses hold 0, 1, … 40 people instead of the people themselves, so the size of the crowd costs nothing.
export function crowd(people: number, waves = 200, floors = Math.ceil(Math.log2(Math.max(1, people / SEATS))) + 2): Crowd {
  const held = Array.from({ length: floors }, () => { const row = new Float64Array(SEATS + 1); row[0] = 1; return row; });
  let seated = 0;
  let steps = 0;
  for (let wave = 0; wave < waves; wave++) {
    let left = people / waves;
    for (let floor = 0; floor < floors && left > 1e-9; floor++) {
      if (held[floor][SEATS] > 0.999999 && floor < floors - 1) continue;
      for (let i = 0; i < TRIES && left > 1e-9; i++) {
        steps += left;
        const went = arrive(held[floor], left / 2 ** floor) * 2 ** floor;
        left -= went;
        seated += went;
      }
    }
  }
  const houses = 2 ** floors - 1;
  return {
    people, seated, houses, floors, steps: steps / people,
    open: held.reduce((sum, row, floor) => sum + (1 - row[0]) * 2 ** floor, 0),
    full: held.reduce((sum, row, floor) => sum + row[SEATS] * 2 ** floor, 0),
  };
}

function arrive(row: Float64Array, each: number) {
  const chance = new Float64Array(SEATS + 1);
  for (let k = 0, log = -each; k <= SEATS; k++) { chance[k] = Math.exp(log); log += Math.log(each) - Math.log(k + 1); }
  const next = new Float64Array(SEATS + 1);
  let before = 0;
  let after = 0;
  for (let n = 0; n <= SEATS; n++) {
    before += n * row[n];
    let rest = row[n];
    for (let k = 0; n + k < SEATS; k++) { const share = row[n] * chance[k]; next[n + k] += share; rest -= share; }
    next[SEATS] += Math.max(0, rest);
  }
  for (let n = 0; n <= SEATS; n++) after += n * next[n];
  row.set(next);
  return Math.min(each, after - before);
}
