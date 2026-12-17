// Saved data from the browser must never crash the game: valid records stay,
// everything else starts over. Fixtures stand in for what old versions wrote.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');
const { list } = require('../challenges.js');
const { apply } = require('./solver.js');
const solutions = require('./solutions.json');

const box = list.find(c => c.id === 'box-room');
const walls = list.find(c => c.id === 'two-rooms');
const empty = { current: null, seen: [], records: {} };
const clone = v => JSON.parse(JSON.stringify(v));

// A game after the first n recorded steps of a challenge's solution.
function after(c, n) {
  let state = E.newGame(c);
  for (const action of solutions[c.id].actions.slice(0, n)) state = apply(c, state, action).state;
  return state;
}

test('nothing usable gives an empty store', () => {
  for (const raw of [null, undefined, 'text', 42, [], true, {}]) {
    assert.deepStrictEqual(E.restore(raw, list).store, empty, String(raw));
  }
});

test('a record that is still good is kept unchanged, in progress and finished', () => {
  const finished = { game: after(box, solutions['box-room'].actions.length), attempt: 3, best: 11 };
  const midway = { game: after(box, 2), attempt: 1, best: null };
  const raw = clone({ current: 'box-room', seen: [1, 2], records: { 'box-room': finished, 'two-rooms': { game: after(walls, 4), attempt: 2, best: 7 } } });
  const { store, dropped } = E.restore(raw, list);
  assert.deepStrictEqual(store, raw);
  assert.deepStrictEqual(dropped, []);
  assert.deepStrictEqual(E.restore(clone({ records: { 'box-room': midway } }), list).store.records['box-room'], midway);
});

test('broken records start over, the rest is kept', () => {
  const good = { game: after(box, 2), attempt: 1, best: null };
  const bad = {
    'two-rooms': { game: { status: 'flying' }, attempt: 1, best: null },
    attic: { attempt: 1, best: null },
    studio: { game: after(box, 2), attempt: 0, best: null },
    loft: { game: after(box, 2), attempt: 1, best: 'high' },
    'first-office': 'nope',
    'guest-room': { game: { ...after(walls, 4), room: 99 }, attempt: 1, best: null },
    'family-flat': { game: { ...after(walls, 4), pieces: [{ cells: 'x', clear: [], name: 'a' }] }, attempt: 1, best: null },
  };
  const { store, dropped } = E.restore(clone({ current: 'box-room', seen: [1], records: { 'box-room': good, ...bad, ghost: good } }), list);
  assert.deepStrictEqual(Object.keys(store.records), ['box-room']);
  assert.deepStrictEqual(dropped.sort(), Object.keys(bad).sort());
  assert.strictEqual(store.current, 'box-room');
});

test('an unknown current challenge, odd seen values and a records list are ignored safely', () => {
  const { store } = E.restore({ current: 'removed-level', seen: [1, 'x', null, 3.5, 2], records: [] }, list);
  assert.strictEqual(store.current, null);
  assert.deepStrictEqual(store.seen, [1, 2]);
  assert.deepStrictEqual(store.records, {});
});

test('a game that was valid at every step of every recorded solution still counts as valid', () => {
  for (const c of list) {
    const steps = solutions[c.id].actions.length;
    for (let n = 0; n <= steps; n++) assert.ok(E.validGame(clone(after(c, n)), c), `${c.id} step ${n}`);
  }
});

test('a fresh record is a new game', () => {
  assert.deepStrictEqual(E.fresh(box), { game: E.newGame(box), attempt: 1, best: null });
});
