const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine.js');
const puzzle = require('../puzzle.js');

const b = E.board(puzzle);
const at = (x, y) => y * b.width + x;
const start = () => E.placeFrontDoor(puzzle, E.newGame(), at(0, 0), 'w').state;

test('front door must be in an outer wall', () => {
  assert.ok(E.placeFrontDoor(puzzle, E.newGame(), at(4, 3), 'n').error);
  assert.ok(start());
});

test('turning and mirroring keep the number of squares', () => {
  for (let turns = 0; turns < 4; turns++) {
    for (const mirrored of [false, true]) assert.strictEqual(E.orient(['###', '#o.'], turns, mirrored).length, 5);
  }
});

test('the front door square stays free', () => {
  assert.match(E.place(puzzle, start(), 0, 0, false, at(0, 0)).error, /front door/);
});

test('a piece outside the flat is refused', () => {
  assert.ok(E.place(puzzle, start(), 0, 0, false, at(10, 0)).error);
});

test('a placed piece leaves a room that can really be closed', () => {
  let s = E.place(puzzle, start(), 0, 0, false, at(7, 7)).state;
  assert.ok(s);
  assert.strictEqual(E.roomProblem(puzzle, s, s.witness.cells, s.witness.door), null);
});

test('walls that cut the hallway are refused', () => {
  let s = start();
  for (let i = 0; i < 4; i++) s = E.skip(puzzle, s).state;
  const wall = [];
  for (let y = 0; y < b.height; y++) if (b.inside.has(at(5, y))) wall.push(at(5, y));
  assert.match(E.roomProblem(puzzle, s, wall, { cell: at(5, 0), side: 'w' }), /hallway/);
});

test('an all-skipped game costs the empty room penalty and never goes below zero', () => {
  let s = start();
  while (s.status !== 'finished') {
    s = s.status === 'furnishing'
      ? E.skip(puzzle, s).state
      : E.closeRoom(puzzle, s, s.witness.cells, s.witness.door).state;
  }
  assert.strictEqual(s.result.empty, 3);
  assert.strictEqual(s.result.total, 0);
});

// The promise of the spec: whatever is accepted, the game can be finished.
// Seed 99 once reached a dead end after the first room.
for (const [first, games] of [[7, 12], [99, 20]]) {
  test(`random games never reach a dead end (seed ${first})`, () => {
    let seed = first;
    const rnd = n => { seed = (seed * 48271) % 2147483647; return seed % n; };
    const cells = [...b.inside];
    let placed = 0;
    for (let game = 0; game < games; game++) {
      let s = null;
      while (!s) s = E.placeFrontDoor(puzzle, E.newGame(), cells[rnd(cells.length)], 'nesw'[rnd(4)]).state;
      while (s.status !== 'finished') {
        if (s.status === 'closing') {
          assert.ok(s.witness, `no witness in game ${game}, room ${s.room}`);
          const result = E.closeRoom(puzzle, s, s.witness.cells, s.witness.door);
          assert.strictEqual(result.error, undefined, `game ${game}, room ${s.room}`);
          s = result.state;
          continue;
        }
        let next = null;
        for (let i = 0; i < 30 && !next; i++) {
          next = E.place(puzzle, s, rnd(2), rnd(4), rnd(2) === 1, cells[rnd(cells.length)]).state;
        }
        if (next) placed++;
        s = next || E.skip(puzzle, s).state;
      }
    }
    assert.ok(placed > games * 5, `only ${placed} pieces placed`);
  });
}
