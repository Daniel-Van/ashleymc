export const SEATS = 40;
const TRIES = 2;
const SWEEP = 24;
const COOL = 30_000;

export const houseOn = (floor: number, roll: number) => 2 ** floor + Math.floor(roll * 2 ** floor);

// Every floor has twice the houses of the one above it, so a crowd of any size is seated in about log2(crowd / 40) steps with nothing shared between servers.
export class Lobby {
  private floor = 0;
  private at = 0;
  private deepest: number;
  private random: () => number;
  private now: () => number;

  constructor(deepest: number, random: () => number = Math.random, now: () => number = Date.now) {
    this.deepest = deepest;
    this.random = random;
    this.now = now;
  }

  get start() { return Math.max(0, this.floor - Math.floor((this.now() - this.at) / COOL)); }

  async seat(enter: (house: number) => Promise<boolean>) {
    const { start } = this;
    const below = Array.from({ length: this.deepest - start + 1 }, (_, i) => start + i);
    const above = Array.from({ length: start }, (_, i) => start - 1 - i);
    const looks = [...[...below, ...above].map((floor) => [floor, TRIES]), [this.deepest, SWEEP]];
    for (const [floor, tries] of looks) {
      const size = 2 ** floor;
      const first = houseOn(floor, this.random()) - size;
      for (let i = 0; i < Math.min(tries, size); i++) {
        const house = size + ((first + i) % size);
        if (!(await enter(house))) continue;
        if (floor >= start) { this.floor = floor; this.at = this.now(); }
        return house;
      }
    }
    return 0;
  }
}
