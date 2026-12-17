// The spec's `config` block and the engine's numbers must be the same.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { CONFIG } = require('../engine/index.js');

const spec = fs.readFileSync(path.join(__dirname, '../../squeeze-inn.allium'), 'utf8');
const block = (spec.match(/^config \{([^}]*)\}/m) || [])[1];

const names = {
  minimum_room_squares: 'minimumRoomSquares',
  points_per_square: 'pointsPerSquare',
  left_out_room_penalty: 'leftOutRoomPenalty',
  spare_squares_per_room: 'spareSquaresPerRoom',
};

test('the spec has a config block', () => {
  assert.ok(block, 'no `config { ... }` block found in squeeze-inn.allium');
});

test('every spec config value equals the engine value', () => {
  const found = {};
  for (const [, key, value] of block.matchAll(/^\s*(\w+):\s*Integer\s*=\s*(-?\d+)/gm)) found[key] = Number(value);
  for (const [key, field] of Object.entries(names)) {
    assert.ok(key in found, `${key} is missing from the spec config`);
    assert.strictEqual(CONFIG[field], found[key], `spec ${key} = ${found[key]}, engine ${field} = ${CONFIG[field]}`);
  }
});

test('the spec and the engine have the same set of numbers', () => {
  const inSpec = [...block.matchAll(/^\s*(\w+):/gm)].map(m => m[1]).sort();
  assert.deepStrictEqual(inSpec, Object.keys(names).sort(), 'config keys differ between the spec and this test');
  assert.deepStrictEqual(Object.keys(CONFIG).sort(), Object.values(names).sort(), 'engine CONFIG keys differ');
});
