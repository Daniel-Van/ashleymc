import { facing, type Dir } from './art';
import { followPet, newPet, type Pet } from './crowd';
import { CALM, type Pose } from './kit';
import { LAND, perchOf, type Perch } from './poses';

const PERCH = 0.5;
const RIBBIT = 'ribbit';
const GROWN = 60;

// Her frog: it follows, climbs in beside her, worries when she faints, and now and then grows.
export class Companion {
  pet: Pet = newPet(0, 0, 'down');
  perch: Perch | null = null;
  perched = 0;
  hop = 0;
  private grown = 0;
  private typed = '';
  private pats: number[] = [];

  get big() { return this.grown > 0; }

  call(x: number, y: number, dir: Dir, dx = -17, dy = 13) { this.pet = newPet(x, y, dir, dx, dy); }

  follow(x: number, y: number, speed: number, hurry: number, dt: number) { followPet(this.pet, x, y, speed, hurry, dt); }

  // Runs circles around her while she is on the floor.
  fret(x: number, y: number, speed: number, since: number, dt: number) {
    const { pet } = this;
    const turn = (since - LAND) * 2.4 + 2.6;
    const [dx, dy] = [x - 8 + Math.cos(turn) * 38 - pet.x, y + 6 + Math.sin(turn) * 13 - pet.y];
    const far = Math.hypot(dx, dy);
    if (far < 0.5) return;
    const move = Math.min(far, speed * 1.7 * dt);
    pet.x += (dx / far) * move;
    pet.y += (dy / far) * move;
    pet.walked += move;
    pet.dir = facing(dx, dy);
  }

  // True on the moment it lands beside her.
  climb(pose: Pose | null, settled: boolean, dt: number) {
    const spot = pose && perchOf(pose);
    if (spot) this.perch = spot;
    const before = this.perched;
    const way = !spot ? -1 : settled ? 1 : 0;
    this.perched = CALM.matches ? Number(Boolean(spot)) : Math.max(0, Math.min(1, before + (way * dt) / PERCH));
    return before < 1 && this.perched === 1;
  }

  update(dt: number) {
    this.hop = Math.max(0, this.hop - dt);
    this.grown = Math.max(0, this.grown - dt);
  }

  grow() { this.grown = GROWN; this.pats = []; }

  // True when five pats came quickly enough to make it grow.
  pat(time: number) {
    this.hop = 0.5;
    this.pet.dir = 'down';
    this.pats = [...this.pats.filter((t) => time - t < 2.5), time];
    return this.pats.length >= 5;
  }

  // Whether the key belongs to the secret word, and whether it finished it.
  hear(key: string) {
    this.typed = (this.typed + key.toLowerCase()).slice(-RIBBIT.length);
    const part = [2, 3, 4, 5, 6].some((n) => this.typed.endsWith(RIBBIT.slice(0, n)));
    return { part, whole: this.typed === RIBBIT };
  }
}
