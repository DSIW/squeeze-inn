// What makes marked squares an illegal room, and which doors a room may have.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');

const f = (name, ...shape) => ({ name, shape });
const puzzle = {
  walls: true,
  outline: ['######', '######', '######', '######'],
  rooms: [{ name: 'Lounge', cards: [] }, { name: 'Den', cards: [] }],
};
const t = (x, y) => y * 6 + x;
const state = (extra = {}) => ({
  status: 'closing', room: 0, card: 0, frontDoor: { cell: t(0, 0), side: 'w' },
  pieces: [], rooms: [], leftOut: [], result: null, ...extra,
});
const problems = (s, cells) => E.wallProblems(puzzle, s, cells);

test('a room needs the minimum number of squares, and says how many were marked', () => {
  assert.deepStrictEqual(problems(state(), [t(4, 0), t(5, 0)]), [
    { message: 'A room needs at least 4 squares; you have marked 2.', cells: [] },
  ]);
  assert.deepStrictEqual(problems(state(), [t(4, 0), t(5, 0), t(4, 1), t(5, 1)]), []);
});

test('squares of a finished room cannot be marked again', () => {
  const built = state({ room: 1, rooms: [{ room: 0, cells: [t(4, 0), t(5, 0), t(4, 1), t(5, 1)], door: { cell: t(4, 1), side: 'w' } }] });
  assert.deepStrictEqual(problems(built, [t(4, 1), t(5, 1), t(4, 2), t(5, 2)]), [
    { message: 'Rooms must not overlap.', cells: [t(4, 1), t(5, 1)] },
  ]);
});

test('the square inside the front door stays hallway, and that is the only complaint', () => {
  assert.deepStrictEqual(problems(state(), [t(0, 0), t(1, 0), t(0, 1), t(1, 1)]), [
    { message: 'The square inside the front door belongs to the hallway.', cells: [t(0, 0)] },
  ]);
});

test('a room must be one connected area; the squares apart are named', () => {
  const cells = [t(3, 0), t(5, 0), t(3, 1), t(5, 1)];
  assert.deepStrictEqual(problems(state(), cells), [
    { message: 'A room must be one connected area.', cells: [t(5, 0), t(5, 1)] },
  ]);
});

test('walls may not cut the hallway in two', () => {
  // A wall across the flat: column 3 in every row.
  const wall = [t(3, 0), t(3, 1), t(3, 2), t(3, 3)];
  const [only, ...rest] = problems(state(), wall);
  assert.strictEqual(rest.length, 0);
  assert.match(only.message, /cut part of the hallway off from the front door/);
  assert.deepStrictEqual(only.cells.sort((a, b) => a - b), [4, 5, 10, 11, 16, 17, 22, 23]);
});

test('walls may not block the door of a finished room, and the door is named', () => {
  const built = state({ room: 1, rooms: [{ room: 0, cells: [t(4, 0), t(5, 0), t(4, 1), t(5, 1)], door: { cell: t(4, 1), side: 'w' } }] });
  assert.deepStrictEqual(problems(built, [t(1, 1), t(2, 1), t(3, 1), t(2, 2)]), [
    { message: 'These walls block the door of the Lounge.', cells: [t(3, 1)] },
  ]);
  assert.deepStrictEqual(problems(built, [t(0, 2), t(1, 2), t(0, 3), t(1, 3)]), []);
});

test('a door may start from any square without furniture that touches the hallway', () => {
  const cells = [t(2, 3), t(3, 3), t(4, 3), t(5, 3)];
  const wall = { room: 0, card: 0, name: 'wall', cells: [t(3, 3)], clear: [] };
  const lamp = { room: 0, card: 1, name: 'lamp', cells: [t(5, 3)], clear: [t(4, 3)] };
  const options = E.doorOptions(puzzle, state({ pieces: [wall, lamp] }), cells);
  // The wall and the lamp's own squares are not doors. The lamp's free square is only
  // reached from (4,3), so a door at (2,3) leaves the lamp cut off.
  assert.deepStrictEqual(options, [
    { cell: t(2, 3), side: 'n', unreachable: ['lamp'] },
    { cell: t(2, 3), side: 'w', unreachable: ['lamp'] },
    { cell: t(4, 3), side: 'n', unreachable: [] },
  ]);
});

test('illegal walls give no door options', () => {
  assert.deepStrictEqual(E.doorOptions(puzzle, state(), [t(4, 0), t(5, 0)]), []);
});
