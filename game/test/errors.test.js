// What the engine refuses, and why. Each rule has a case that must be rejected.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');
const puzzle = require('./fixture.js');
const { list } = require('../challenges.js');

const f = (name, ...shape) => ({ name, shape });
const tiny = {
  walls: true,
  outline: ['######', '######', '######', '######'],
  rooms: [{ name: 'Room', cards: [
    [f('sofa', '##', 'oo'), f('chair', '#', 'o')],
    [f('plant', '#'), f('big plant', '##')],
  ] }],
};
const t = (x, y) => y * 6 + x;
const ok = result => { assert.strictEqual(result.error, undefined); return result.state; };
const door = () => ok(E.placeFrontDoor(tiny, E.newGame(tiny), 0, 'w'));
// One sofa placed and the second card skipped: the walls are next.
const closing = () => ok(E.skip(tiny, ok(E.place(tiny, door(), 0, 0, t(4, 2)))));

test('the front door can be placed only once, and cards only after it', () => {
  assert.match(E.placeFrontDoor(tiny, door(), 6, 'w').error, /already placed/);
  assert.match(E.place(tiny, E.newGame(tiny), 0, 0, t(2, 2)).error, /No furniture can be placed now/);
  assert.match(E.skip(tiny, E.newGame(tiny)).error, /no card to skip/);
  assert.match(E.finish(tiny, door()).error, /Finish the cards of this room first/);
});

test('walls can be drawn only once the cards of the room are used', () => {
  assert.match(E.closeRoom(tiny, door(), [t(4, 2), t(5, 2), t(4, 3), t(5, 3)], { cell: t(4, 2), side: 'n' }).error, /Finish the cards/);
});

test('a room with too few squares, or with the front door square, is refused', () => {
  const small = E.wallProblems(tiny, closing(), [t(4, 3), t(5, 3)]);
  assert.ok(small.some(p => /needs at least/.test(p.message)));
  const hall = E.wallProblems(tiny, closing(), [t(0, 0), t(1, 0), t(0, 1), t(1, 1)]);
  assert.ok(hall.some(p => /front door belongs to the hallway/.test(p.message)));
});

test('closing a room with illegal walls or a door that does not fit is refused with the reason', () => {
  const walls = E.closeRoom(tiny, closing(), [t(4, 3), t(5, 3)], { cell: t(4, 3), side: 's' });
  assert.match(walls.error, /needs at least/);
  assert.ok(Array.isArray(walls.cells));
  const cells = [t(4, 2), t(5, 2), t(4, 3), t(5, 3)];
  const wrongDoor = E.closeRoom(tiny, closing(), cells, { cell: t(5, 3), side: 'e' });
  assert.match(wrongDoor.error, /The door must lead into the hallway/);
});

test('a room must include its furniture and may not overlap an earlier room', () => {
  const two = { walls: true, outline: tiny.outline, rooms: [
    { name: 'A', cards: [[f('sofa', '##', 'oo'), f('chair', '#', 'o')]] },
    { name: 'B', cards: [[f('sofa', '##', 'oo'), f('chair', '#', 'o')]] },
  ] };
  let s = ok(E.placeFrontDoor(two, E.newGame(two), 0, 'w'));
  s = ok(E.place(two, s, 0, 0, t(4, 2)));
  const first = [t(4, 2), t(5, 2), t(4, 3), t(5, 3)];
  s = ok(E.closeRoom(two, s, first, E.doorOptions(two, s, first)[0]));
  s = ok(E.place(two, s, 0, 0, t(1, 2)));
  assert.strictEqual(s.status, 'closing');
  assert.ok(E.wallProblems(two, s, [t(1, 2), t(2, 2), t(4, 2), t(5, 2)]).some(p => /Rooms must not overlap/.test(p.message)));
  assert.ok(E.wallProblems(two, s, [t(1, 3), t(2, 3), t(3, 3), t(3, 2)]).some(p => /Include the whole sofa/.test(p.message)));
});

test('a flood fill that starts outside the allowed squares finds nothing', () => {
  assert.strictEqual(E.flood(E.board(tiny), 0, new Set([1, 2])).size, 0);
});

test('saved games that miss a front door or their lists are not valid', () => {
  const c = list[0];
  const game = E.newGame(c);
  assert.ok(E.validGame(game, c));
  assert.ok(!E.validGame({ ...game, status: 'furnishing', frontDoor: undefined }, c), 'a started game needs its front door');
  assert.ok(!E.validGame({ ...game, pieces: 'none' }, c));
  assert.ok(!E.validGame({ ...game, rooms: null }, c));
  assert.ok(!E.validGame({ ...game, leftOut: {} }, c));
});

test('the fixture flat also refuses a second front door', () => {
  const s = ok(E.placeFrontDoor(puzzle, E.newGame(puzzle), 0, 'w'));
  assert.ok(E.placeFrontDoor(puzzle, s, 12, 'w').error);
});

test('the square in front of a finished room\'s door stays free', () => {
  const two = { walls: true, outline: tiny.outline, rooms: [
    { name: 'A', cards: [[f('sofa', '##', 'oo'), f('chair', '#', 'o')]] },
    { name: 'B', cards: [[f('sofa', '##', 'oo'), f('chair', '#', 'o')]] },
  ] };
  let s = ok(E.placeFrontDoor(two, E.newGame(two), 0, 'w'));
  s = ok(E.place(two, s, 0, 0, t(4, 2)));
  const first = [t(4, 2), t(5, 2), t(4, 3), t(5, 3)];
  s = ok(E.closeRoom(two, s, first, { cell: t(4, 3), side: 'w' }));
  const front = t(3, 3);
  // The sofa on it, the sofa's free squares on it, and the chair on it: all refused, with the door named.
  for (const [item, anchor] of [[0, t(2, 3)], [0, t(3, 2)], [1, front]]) {
    const { problems } = E.pieceAt(two, s, item, 0, anchor);
    assert.ok(problems.some(p => /in front of the A door/.test(p.message) && p.cells.includes(front)), `item ${item} at ${anchor}`);
    assert.match(E.place(two, s, item, 0, anchor).error, /in front of the A door/);
  }
  // Right next to it is fine.
  assert.strictEqual(E.pieceAt(two, s, 0, 0, t(1, 2)).problems.length, 0);
});
