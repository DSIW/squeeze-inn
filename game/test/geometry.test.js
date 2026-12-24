// Turning pieces, the board grid, neighbours and flood fill.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');

const cellsOf = (rows, turns) => E.orient(rows, turns).map(c => `${c.x},${c.y}${c.ch}`);

test('a piece keeps its shape when turned and always starts at 0,0, in reading order', () => {
  const rows = ['##', 'o.'];
  assert.deepStrictEqual(cellsOf(rows, 0), ['0,0#', '1,0#', '0,1o']);
  assert.deepStrictEqual(cellsOf(rows, 1), ['0,0o', '1,0#', '1,1#']);
  assert.deepStrictEqual(cellsOf(rows, 2), ['1,0o', '0,1#', '1,1#']);
  assert.deepStrictEqual(cellsOf(rows, 3), ['0,0#', '0,1#', '1,1o']);
  assert.deepStrictEqual(cellsOf(['#.', '##'], 2), ['0,0#', '1,0#', '1,1#']);
  assert.deepStrictEqual(cellsOf(['###'], 1), ['0,0#', '0,1#', '0,2#']);
  assert.deepStrictEqual(cellsOf(['##'], 4), cellsOf(['##'], 0));
});

const b = E.board({ outline: ['##.', '###'] });

test('the board is as wide and as high as the outline, and only # squares are inside', () => {
  assert.strictEqual(b.width, 3);
  assert.strictEqual(b.height, 2);
  assert.deepStrictEqual([...b.inside], [0, 1, 3, 4, 5]);
});

test('stepping off any edge of the board gives -1', () => {
  assert.strictEqual(E.step(b, 0, 'n'), -1);
  assert.strictEqual(E.step(b, 0, 'w'), -1);
  assert.strictEqual(E.step(b, 5, 's'), -1);
  assert.strictEqual(E.step(b, 5, 'e'), -1);
  assert.strictEqual(E.step(b, 4, 's'), -1);
  assert.strictEqual(E.step(b, 4, 'n'), 1);
  assert.strictEqual(E.step(b, 4, 'w'), 3);
  assert.strictEqual(E.step(b, 3, 'e'), 4);
  assert.strictEqual(E.step(b, 0, 's'), 3);
});

test('neighbours leaves out what is off the board', () => {
  assert.deepStrictEqual(E.neighbours(b, 0).sort(), [1, 3]);
  assert.deepStrictEqual(E.neighbours(b, 4).sort(), [1, 3, 5]);
});

test('flood fill reaches what is connected through allowed squares, in a growing queue', () => {
  const wide = E.board({ outline: ['######'] });
  const all = new Set([0, 1, 2, 3, 4, 5]);
  assert.deepStrictEqual([...E.flood(wide, 0, all)].sort(), [0, 1, 2, 3, 4, 5]);
  assert.deepStrictEqual([...E.flood(wide, 0, new Set([0, 1, 2, 4, 5]))].sort(), [0, 1, 2]);
  assert.deepStrictEqual([...E.minus(all, new Set([1]), new Set([4, 5]))].sort(), [0, 2, 3]);
});
