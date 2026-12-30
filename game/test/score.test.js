// The score: squares count for what the config says, left-out rooms cost what the config says.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');
const { loadAsScript } = require('./script-page.js');

const piece = (name, ...cells) => ({ room: 0, card: 0, name, cells, clear: [] });
const state = (pieces, leftOut = []) => ({ status: 'finished', room: 0, card: 0, frontDoor: null, pieces, rooms: [], leftOut, result: null });
const puzzle = { walls: true, outline: ['######'], rooms: [{ name: 'A', cards: [] }] };

test('squares score, left-out rooms cost, and the total never goes below zero', () => {
  const s = state([piece('sofa', 1, 2), piece('plant', 4)]);
  assert.deepStrictEqual(E.score(puzzle, s), { squares: 3, notReachable: 0, leftOut: 0, total: 3, floored: false });
  assert.deepStrictEqual(E.score(puzzle, state(s.pieces, ['Den'])), { squares: 3, notReachable: 0, leftOut: 1, total: 0, floored: false });
  assert.strictEqual(E.score(puzzle, state([piece('rug', 0, 1, 2, 3, 4)], ['Den'])).total, 2);
  assert.strictEqual(E.score(puzzle, state([], ['Den', 'Loft'])).total, 0);
  assert.strictEqual(E.score(puzzle, state([], ['Den', 'Loft'])).floored, true);
});

test('the numbers come from the config: points per square and the left-out penalty', () => {
  const page = { Engine: { CONFIG: { pointsPerSquare: 2, leftOutRoomPenalty: 5 }, unreachable: () => [] } };
  loadAsScript('score', page);
  const run = s => page.Engine.score(puzzle, s);
  assert.strictEqual(run(state([piece('sofa', 1, 2, 3)])).total, 6);
  assert.strictEqual(run(state([piece('sofa', 1, 2, 3)], ['Den'])).total, 1);
  assert.strictEqual(run(state([piece('sofa', 1, 2, 3)], ['Den', 'Loft'])).total, 0);
});
