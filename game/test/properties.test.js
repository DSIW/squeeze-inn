// Facts that must hold in every position of every random game (#62): a saved
// game comes back identical, the hallway check agrees with a plain flood
// fill, and long runs of games always end. A failing seed is in the message,
// so the game can be replayed with randomGame(challenge, seed).
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine/index.js');
const { list } = require('../challenges.js');
const { randomGame, broken } = require('./player.js');

const json = v => JSON.stringify(v);
// More seeds for a long soak: SOAK=500 npm test
const SEEDS = Number(process.env.SOAK) || 10;
const SIDES = Object.keys(E.SIDES);

// Squares reachable from start over `space` without stepping on furniture.
function reach(b, start, space, furniture) {
  const seen = new Set();
  const todo = [start];
  while (todo.length) {
    const cell = todo.pop();
    if (seen.has(cell) || !space.has(cell) || furniture.has(cell)) continue;
    seen.add(cell);
    for (const side of SIDES) todo.push(E.step(b, cell, side));
  }
  return seen;
}

// The pieces whose free squares cannot all be reached, found without the engine's help.
function cutOffNames(b, space, start, pieces) {
  const furniture = new Set(pieces.flatMap(p => p.cells));
  const reached = reach(b, start, space, furniture);
  return pieces.filter(p => p.clear.some(x => !reached.has(x))).map(p => p.name).sort();
}

function expected(c, state) {
  const b = E.board(c);
  const names = [];
  const piecesOf = room => state.pieces.filter(p => p.room === room);
  for (const r of state.rooms) names.push(...cutOffNames(b, new Set(r.cells), r.door.cell, piecesOf(r.room)));
  if (state.frontDoor && (state.status === 'furnishing' || state.status === 'closing')) {
    const built = new Set(state.rooms.flatMap(r => r.cells));
    const open = new Set([...b.inside].filter(x => !built.has(x)));
    names.push(...cutOffNames(b, open, state.frontDoor.cell, piecesOf(state.room)));
  }
  return names.sort();
}

for (const c of list) {
  test(`${c.id}: random games keep the hallway check honest, and survive saving`, () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const { steps, state } = randomGame(c, seed);
      assert.strictEqual(state.status, 'finished', `seed ${seed}`);
      for (const { after } of steps) {
        assert.deepStrictEqual(broken(c, after), [], `seed ${seed}`);
        assert.deepStrictEqual(E.unreachable(c, after).map(u => u.piece.name).sort(), expected(c, after), `seed ${seed}`);
        // Save, read back through storage text, restore: the same game.
        const raw = JSON.parse(json({ current: c.id, seen: [], records: { [c.id]: { game: after, attempt: 1, best: null } } }));
        const { store, dropped } = E.restore(raw, list);
        assert.deepStrictEqual(dropped, [], `seed ${seed}`);
        assert.strictEqual(json(store.records[c.id].game), json(after), `seed ${seed}`);
      }
    }
  });
}
