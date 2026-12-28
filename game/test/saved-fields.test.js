// Saved data, field by field: each damaged field must make the record start over,
// and each good variant of it must be kept.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');
const { list } = require('../challenges.js');

const box = list.find(c => c.id === 'box-room');
const piece = { room: 0, card: 0, name: 'sofa', cells: [1, 2], clear: [3] };
const room = { room: 0, cells: [1, 2, 3, 4], door: { cell: 1, side: 'w' } };
const base = () => ({
  status: 'furnishing', room: 0, card: 0, frontDoor: { cell: 0, side: 'w' },
  pieces: [piece], rooms: [room], leftOut: [], result: null,
});
const valid = game => E.validGame(game, box);
const with_ = changes => ({ ...base(), ...changes });

test('the base game used below is valid', () => {
  assert.strictEqual(valid(base()), true);
});

test('the status must be one of the known ones', () => {
  for (const status of ['door', 'furnishing', 'review', 'closing']) assert.strictEqual(valid(with_({ status, frontDoor: status === 'door' ? null : base().frontDoor })), true, status);
  assert.strictEqual(valid(with_({ status: 'finished', result: { total: 5 } })), true);
  for (const status of ['', 'done', undefined, 3, null]) assert.strictEqual(valid(with_({ status })), false, String(status));
});

test('room and card are whole numbers; the room must exist, the card may be any number from 0', () => {
  assert.strictEqual(valid(with_({ room: box.rooms.length - 1 })), true);
  for (const bad of [box.rooms.length, -1, 0.5, "0", null, undefined]) assert.strictEqual(valid(with_({ room: bad })), false, String(bad));
  assert.strictEqual(valid(with_({ card: 0 })), true);
  assert.strictEqual(valid(with_({ card: 99 })), true);
  for (const card of [-1, 1.5, '1', null, undefined]) assert.strictEqual(valid(with_({ card })), false, String(card));
});

test('a game past the door needs a front door, a finished game needs a result', () => {
  assert.strictEqual(valid(with_({ status: 'door', frontDoor: null })), true);
  for (const frontDoor of [null, undefined, 'door', []]) assert.strictEqual(valid(with_({ frontDoor })), false, String(frontDoor));
  assert.strictEqual(valid(with_({ status: 'finished', result: null })), false);
  assert.strictEqual(valid(with_({ status: 'finished', result: 7 })), false);
  assert.strictEqual(valid(with_({ status: 'review', result: null })), true);
});

test('pieces need a name and whole-number squares', () => {
  const bad = [{ ...piece, name: 3 }, { ...piece, name: undefined }, { ...piece, cells: [1.5] }, { ...piece, clear: ['3'] },
    { ...piece, cells: 'x' }, null, 'sofa'];
  for (const p of bad) assert.strictEqual(valid(with_({ pieces: [p] })), false, JSON.stringify(p));
});

test('rooms need squares and a door that is an object', () => {
  const bad = [{ ...room, cells: [1, 'a'] }, { ...room, cells: undefined }, { ...room, door: null }, { ...room, door: 'w' },
    { ...room, door: [] }, null, 'room'];
  for (const r of bad) assert.strictEqual(valid(with_({ rooms: [r] })), false, JSON.stringify(r));
});

test('a saved record needs a game, a whole attempt number from 1 and a number or null as best', () => {
  const good = { game: base(), attempt: 1, best: null };
  const kept = rec => 'box-room' in E.restore({ records: { 'box-room': rec } }, list).store.records;
  assert.strictEqual(kept(good), true);
  assert.strictEqual(kept({ ...good, best: 0 }), true);
  assert.strictEqual(kept({ ...good, best: 11.5 }), true);
  for (const best of [undefined, 'high', NaN, Infinity, true]) assert.strictEqual(kept({ ...good, best }), false, String(best));
  for (const attempt of [0, -2, 1.5, '1', null]) assert.strictEqual(kept({ ...good, attempt }), false, String(attempt));
});

test('the current challenge is remembered only if it is a known id', () => {
  assert.strictEqual(E.restore({ current: 'box-room' }, list).store.current, 'box-room');
  for (const current of ['nope', 7, null, ['box-room'], { id: 'box-room' }]) assert.strictEqual(E.restore({ current }, list).store.current, null, String(current));
});

test('a piece may remember its card shape and turns, and they must give back its squares', () => {
  // A sofa of two squares with a free square below one end, turned once: two solid squares, one free.
  const placed = { ...piece, shape: ['##', 'o.'], turns: 1 };
  assert.strictEqual(valid(with_({ pieces: [placed] })), true);
  for (const turns of [0, 2, 3]) assert.strictEqual(valid(with_({ pieces: [{ ...placed, turns }] })), true, `turns ${turns}`);
  // Old saves have neither.
  assert.strictEqual(valid(with_({ pieces: [piece] })), true);
  const bad = [
    { ...placed, turns: undefined }, { ...placed, shape: undefined },
    { ...placed, turns: 4 }, { ...placed, turns: -1 }, { ...placed, turns: 1.5 }, { ...placed, turns: '1' },
    { ...placed, shape: 'sofa' }, { ...placed, shape: [] }, { ...placed, shape: [1, 2] }, { ...placed, shape: ['##', 'x.'] },
    { ...placed, shape: ['#', 'o'] }, // one solid square, but the piece has two
    { ...placed, shape: ['##', 'oo'] }, // two free squares, but the piece has one
    { ...placed, shape: ['###', 'o..'] },
    // Right counts, but a row with something else in it, at the start, the end or in a later row.
    { ...placed, shape: ['x##', 'o'] }, { ...placed, shape: ['##x', 'o'] }, { ...placed, shape: ['##', 'ox'] },
    // Rows that are not text, even if they would read as text.
    { ...placed, shape: [['##'], ['o.']] },
  ];
  for (const p of bad) assert.strictEqual(valid(with_({ pieces: [p] })), false, JSON.stringify(p));
  // A row that is a list of one square reads as text, but is not text.
  const one = { ...piece, cells: [1], clear: [3], shape: ['#', 'o'], turns: 0 };
  assert.strictEqual(valid(with_({ pieces: [one] })), true);
  assert.strictEqual(valid(with_({ pieces: [{ ...one, shape: [['#'], ['o']] }] })), false);
});
