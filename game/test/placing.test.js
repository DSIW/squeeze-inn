// Where a piece may not stand, and what the player is told.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');

const f = (name, ...shape) => ({ name, shape });
const puzzle = {
  walls: true,
  outline: ['######', '######', '######', '######'],
  rooms: [
    { name: 'Lounge', cards: [
      [f('sofa', '##', 'oo'), f('chair', '#', 'o')],
      [f('stool', '#', 'o'), f('plant', '#')],
    ] },
    { name: 'Den', cards: [[f('sofa', '##', 'oo'), f('chair', '#', 'o')]] },
  ],
};
const t = (x, y) => y * 6 + x;
const ok = result => { assert.strictEqual(result.error, undefined); return result.state; };
const start = () => ok(E.placeFrontDoor(puzzle, E.newGame(puzzle), 0, 'w'));
const messages = problems => problems.map(p => p.message);

test('squares beyond the left or right edge are outside, not on the next row', () => {
  const s = start();
  // The sofa's second square would be in column 6: the first square of the next row.
  const right = E.pieceAt(puzzle, s, 0, 0, t(5, 1)).problems;
  assert.deepStrictEqual(right, [{ message: 'Part of the sofa would be outside the flat.', cells: [] }]);
  // Turned a quarter, the sofa needs the column to the left of column 0.
  const left = E.pieceAt(puzzle, s, 0, 1, t(0, 1)).problems;
  assert.deepStrictEqual(left, [{ message: 'Part of the sofa would be outside the flat.', cells: [] }]);
  assert.deepStrictEqual(E.pieceAt(puzzle, s, 0, 0, t(4, 1)).problems, []);
});

test('squares above or below the flat are outside', () => {
  const s = start();
  assert.strictEqual(E.pieceAt(puzzle, s, 0, 0, t(2, 3)).problems.length, 1);
  assert.strictEqual(E.pieceAt(puzzle, s, 0, 2, t(2, 0)).problems.length, 1);
});

test('a piece in a finished room is refused with the room named, square by square', () => {
  let s = start();
  s = ok(E.place(puzzle, s, 0, 0, t(4, 2)));
  s = ok(E.skip(puzzle, s));
  const cells = [t(4, 2), t(5, 2), t(4, 3), t(5, 3)];
  s = ok(E.closeRoom(puzzle, s, cells, { cell: t(4, 3), side: 'w' }));
  const { problems } = E.pieceAt(puzzle, s, 0, 0, t(4, 2));
  assert.deepStrictEqual(problems, [{ message: 'That space belongs to the finished Lounge.', cells: [t(4, 2), t(5, 2), t(4, 3), t(5, 3)] }]);
});

test('free squares may not lie on furniture, and furniture may not lie on free squares', () => {
  let s = start();
  s = ok(E.place(puzzle, s, 0, 0, t(1, 2)));
  // The stool's free square is where the sofa stands.
  const onSofa = E.pieceAt(puzzle, s, 0, 0, t(1, 1)).problems;
  assert.deepStrictEqual(onSofa, [{ message: 'The stool needs free space where the sofa stands.', cells: [t(1, 2)] }]);
  // The plant would stand on the sofa's free square; the stool's own free square is fine.
  const onFree = E.pieceAt(puzzle, s, 1, 0, t(1, 3)).problems;
  assert.deepStrictEqual(messages(onFree), ['The sofa needs that square free.']);
  assert.deepStrictEqual(E.pieceAt(puzzle, s, 1, 0, t(4, 1)).problems, []);
});

test('a piece remembers the card shape as written and how it was turned', () => {
  const s = start();
  for (const turns of [0, 1, 2, 3]) {
    const { piece } = E.pieceAt(puzzle, s, 0, turns, t(2, 1));
    assert.deepStrictEqual(piece.shape, ['##', 'oo']);
    assert.strictEqual(piece.turns, turns);
  }
  // The shape is a copy: changing it does not change the challenge.
  const { piece } = E.pieceAt(puzzle, s, 0, 0, t(2, 1));
  assert.notStrictEqual(piece.shape, puzzle.rooms[0].cards[0][0].shape);
  assert.strictEqual(E.pieceAt(puzzle, s, 1, 2, t(2, 1)).piece.name, 'chair');
  assert.deepStrictEqual(E.pieceAt(puzzle, s, 1, 2, t(2, 1)).piece.shape, ['#', 'o']);
});
