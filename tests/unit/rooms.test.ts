import * as fc from 'fast-check';
import { expect, it } from 'vitest';
import { planRooms } from '../../src/museum/rooms.ts';

it('hangs every painting, at most four to a room', () => {
  fc.assert(fc.property(fc.integer({ min: 0, max: 200 }), (pieces) => {
    const rooms = planRooms(pieces).flat();
    expect(rooms.reduce((sum, room) => sum + room.pieces, 0)).toBe(pieces);
    expect(rooms.every((room) => room.pieces > 0 && room.pieces <= 4)).toBe(true);
    expect(new Set(rooms.map(({ name }) => name)).size).toBe(rooms.length);
  }));
});
