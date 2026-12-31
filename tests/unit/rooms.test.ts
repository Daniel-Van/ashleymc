import * as fc from 'fast-check';
import { expect, it } from 'vitest';
import { planRooms } from '../../src/museum/rooms.ts';

it('hangs every painting with room to breathe', () => {
  fc.assert(fc.property(fc.integer({ min: 0, max: 200 }), (pieces) => {
    const rooms = planRooms(pieces).flat();
    expect(rooms.reduce((sum, room) => sum + room.pieces, 0)).toBe(pieces);
    expect(rooms.every((room) => room.pieces > 0 && room.pieces <= (pieces > 106 ? 4 : 2))).toBe(true);
    expect(planRooms(pieces).length).toBeLessThanOrEqual(21);
    expect(new Set(rooms.map(({ name }) => name)).size).toBe(rooms.length);
  }));
});
