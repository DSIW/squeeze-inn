// Reachability of free squares: which pieces would score nothing, and which squares are cut off.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');

// One row of five squares: 0 1 2 3 4. A wall piece on 2 splits it.
const row = { walls: true, outline: ['#####'], rooms: [{ name: 'A', cards: [] }] };
const b = E.board(row);
const wall = { room: 0, card: 0, name: 'wall', cells: [2], clear: [] };
const lamp = { room: 0, card: 1, name: 'lamp', cells: [4], clear: [1, 3] };
const rug = { room: 0, card: 2, name: 'rug', cells: [0], clear: [] };
const all = new Set([0, 1, 2, 3, 4]);

test('cutOff names the free squares that cannot be reached, and only those', () => {
  const found = E.cutOff(b, all, 0, [wall, lamp]);
  assert.strictEqual(found.length, 1);
  assert.strictEqual(found[0].piece, lamp);
  assert.deepStrictEqual(found[0].cells, [3]);
});

test('cutOff ignores pieces whose free squares are all reached, and pieces without free squares', () => {
  assert.deepStrictEqual(E.cutOff(b, all, 0, [lamp]), []);
  assert.deepStrictEqual(E.cutOff(b, all, 0, [wall, rug]), []);
  const near = { room: 0, card: 3, name: 'near', cells: [4], clear: [1] };
  assert.deepStrictEqual(E.cutOff(b, all, 0, [wall, near]), []);
});

const game = (status, rooms) => ({
  status, room: 0, card: 0, frontDoor: { cell: 0, side: 'w' },
  pieces: [wall, lamp], rooms, leftOut: [], result: null,
});

test('a finished room is judged from its own door', () => {
  const done = game('finished', [{ room: 0, cells: [0, 1, 2, 3, 4], door: { cell: 0, side: 'w' } }]);
  const found = E.unreachable(row, done);
  assert.strictEqual(found.length, 1);
  assert.strictEqual(found[0].piece, lamp);
  assert.deepStrictEqual(found[0].cells, [3]);
  assert.strictEqual(found[0].message, "The lamp cannot be reached from its room's door: 0 points.");
});

test('the room being furnished is judged from the front door, until it is closed in', () => {
  for (const status of ['furnishing', 'closing']) {
    const [only, ...rest] = E.unreachable(row, game(status, []));
    assert.strictEqual(rest.length, 0, status);
    assert.strictEqual(only.piece, lamp);
    assert.deepStrictEqual(only.cells, [3]);
    assert.strictEqual(only.message, 'The lamp cannot be reached from the front door yet: it would score 0.');
  }
  assert.deepStrictEqual(E.unreachable(row, game('review', [])), []);
  assert.deepStrictEqual(E.unreachable(row, game('door', [])), []);
});

test('without walls the message speaks of the door, not the front door', () => {
  const [only] = E.unreachable({ ...row, walls: false }, game('furnishing', []));
  assert.strictEqual(only.message, 'The lamp cannot be reached from the door: it would score 0.');
});

test('with no front door yet nothing is judged', () => {
  assert.deepStrictEqual(E.unreachable(row, { ...game('furnishing', []), frontDoor: null }), []);
});
