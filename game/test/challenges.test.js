// Challenges are data, so a bad entry should fail here with a clear message.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');
const { levels, list } = require('../challenges.js');
const solutions = require('./solutions.json');

const pieces = c => c.rooms.flatMap(r => r.cards.flat());

test('ids are unique, lower-case words with dashes', () => {
  const ids = list.map(c => c.id);
  assert.strictEqual(new Set(ids).size, ids.length, 'duplicate id');
  for (const id of ids) assert.match(id, /^[a-z]+(-[a-z]+)*$/, id);
});

test('levels: every level has a title, text and example, and two challenges', () => {
  levels.forEach((level, i) => {
    assert.ok(level.title && level.text && level.example.length, `level ${i + 1} is incomplete`);
    assert.strictEqual(list.filter(c => c.level === i + 1).length, 2, `level ${i + 1} should have two challenges`);
  });
  for (const c of list) assert.ok(c.level >= 1 && c.level <= levels.length, `${c.id}: level ${c.level}`);
});

test('every challenge has a recorded solution that reaches the master target', () => {
  assert.deepStrictEqual(Object.keys(solutions).sort(), list.map(c => c.id).sort(), 'solutions.json and challenges differ');
  for (const c of list) {
    assert.ok(Number.isInteger(c.complete) && c.complete > 0, `${c.id}: complete target`);
    assert.ok(c.complete < c.master, `${c.id}: complete must be below master`);
    assert.ok(solutions[c.id].score >= c.master, `${c.id}: best recorded ${solutions[c.id].score} is below master ${c.master}`);
  }
});

test('outlines are rectangular grids of # and . with one connected flat', () => {
  for (const c of list) {
    assert.ok(c.outline.every(row => row.length === c.outline[0].length), `${c.id}: rows differ in length`);
    assert.ok(c.outline.every(row => /^[#.]+$/.test(row)), `${c.id}: unknown character in outline`);
    const b = E.board(c);
    const reached = E.flood(b, [...b.inside][0], b.inside);
    assert.strictEqual(reached.size, b.inside.size, `${c.id}: the flat is not one connected area`);
  }
});

test('a ready-made room has a door on an outer wall, a walled flat has none', () => {
  for (const c of list) {
    assert.strictEqual(c.walls, c.level > 2, `${c.id}: walls follow the level`);
    if (c.walls) { assert.strictEqual(c.door, undefined, `${c.id}: door given for a walled flat`); continue; }
    const b = E.board(c);
    const cell = c.door.at[1] * b.width + c.door.at[0];
    assert.ok(b.inside.has(cell), `${c.id}: door outside the flat`);
    const out = E.step(b, cell, c.door.side);
    assert.ok(out < 0 || !b.inside.has(out), `${c.id}: door does not lead outside`);
  }
});

test('every card has two different pieces with valid shapes and names', () => {
  for (const c of list) {
    for (const room of c.rooms) {
      for (const card of room.cards) {
        assert.strictEqual(card.length, 2, `${c.id}: a card needs exactly two pieces`);
        assert.notStrictEqual(card[0].name, card[1].name, `${c.id}: both pieces on a card are called ${card[0].name}`);
        assert.notDeepStrictEqual(card[0].shape, card[1].shape, `${c.id}: ${card[0].name} and ${card[1].name} look the same`);
      }
    }
    for (const p of pieces(c)) {
      assert.ok(p.name && p.name.length <= 14, `${c.id}: name "${p.name}" is empty or too long for the plan`);
      assert.ok(p.shape.every(r => r.length === p.shape[0].length), `${c.id}: ${p.name} rows differ in length`);
      assert.ok(p.shape.every(r => /^[#o.]+$/.test(r)), `${c.id}: ${p.name} has an unknown character`);
      assert.ok(p.shape.join('').includes('#'), `${c.id}: ${p.name} has no solid square`);
    }
  }
});

test('room names are unique inside a challenge and every room has cards', () => {
  for (const c of list) {
    const names = c.rooms.map(r => r.name);
    assert.strictEqual(new Set(names).size, names.length, `${c.id}: duplicate room name`);
    assert.ok(c.rooms.every(r => r.cards.length > 0), `${c.id}: a room has no cards`);
  }
});
