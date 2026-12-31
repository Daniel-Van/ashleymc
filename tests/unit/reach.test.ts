import { describe, expect, it } from 'vitest';
import { sidesOf } from '../../src/museum/reach.ts';

const plan = (...lines: string[]) => ({ cols: lines[0].length, rows: lines.length, solid: Uint8Array.from(lines.join(''), (c) => Number(c !== '.')) });
const spot = (cx: number, cy: number, hit: [number, number, number, number]) => ({ x: cx * 16 + 8, y: cy * 16 + 10, hit: hit.map((n) => n * 16) as [number, number, number, number] });

describe('using things from any side', () => {
  it('reaches all the way around something in the open', () => {
    const { ring } = sidesOf(plan('......', '......', '..##..', '..##..', '......', '......'), spot(4, 2, [2, 2, 2, 2]));
    for (const [cx, cy] of [[1, 2], [1, 3], [4, 2], [4, 3], [2, 4], [3, 4]]) expect(ring.has(cy * 6 + cx), `${cx},${cy}`).toBe(true);
    expect(ring.has(0)).toBe(false);
  });

  it('never reaches through a wall', () => {
    const { ring } = sidesOf(plan('..#...', '..##..', '..#...', '..#...', '..#...'), spot(4, 1, [3, 1, 1, 1]));
    expect(ring.size).toBeGreaterThan(0);
    for (const at of ring) expect(at % 6).toBeGreaterThan(2);
  });

  it('has no sides when it cannot be clicked', () => {
    expect(sidesOf(plan('...', '...'), spot(1, 1, [0, 0, 0, 0])).ring.size).toBe(0);
  });
});
